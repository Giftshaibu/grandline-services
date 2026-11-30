import { describe, it, expect, vi, beforeEach } from "vitest";
import {
  screen,
  fireEvent,
  waitFor,
  within,
  act,
} from "@testing-library/react";
vi.mock("../src/lib/config", () => ({
  liveServices: true,
  liveMobility: true,
  liveRides: true,
  apiBaseUrl: "https://api.example.test",
  ecosystem: [],
}));
const auth = vi.hoisted(() => ({
  staff: true,
  token: vi.fn(async () => "fresh-token"),
}));
vi.mock("../src/components/auth-session", () => ({
  AuthSession: ({ children }: { children: (value: unknown) => unknown }) =>
    children({ staff: auth.staff, scope: "test-org", getToken: auth.token }),
}));
vi.mock("../src/lib/business-api", async (original) => ({
  ...(await original<typeof import("../src/lib/business-api")>()),
  businessRequest: vi.fn(),
}));
import { businessRequest } from "../src/lib/business-api";
import { StaffApplications } from "../src/components/staff-applications";
import { renderStaff } from "./staff-test-router";
const request = vi.mocked(businessRequest);
const id = "12345678-1234-4234-8234-123456789012";
const application = {
  id,
  businessId: id,
  version: 2,
  status: "pending",
  payload: { name: "Fixture Workshop" },
  media: [],
  events: [],
};
beforeEach(() => {
  auth.staff = true;
  request.mockReset();
  request.mockImplementation(async (path) => {
    if (path.includes("business-billing"))
      return {
        billing: null,
        reviewRequired: false,
        overdue: false,
        categoryGuidance: [],
        payments: [],
        events: [],
        instructions: {
          paymentAccounts: [],
          contactPath: "/contact",
          message: "Fixture only",
        },
      };
    if (path.includes("product-enquiries"))
      return {
        limit: 50,
        enquiries: [
          {
            id,
            name: "Fixture Customer",
            email: "fixture@example.test",
            message: "Please advise on availability.",
            listingName: "Fixture Workshop",
            createdAt: "2026-11-30T10:00:00Z",
          },
        ],
      };
    if (path.includes("?status="))
      return { items: [application], nextCursor: null };
    return { application };
  });
});
describe("staff workspace", () => {
  it("shows genuine queue previews without inventing totals or workflow actions", async () => {
    renderStaff(<StaffApplications />, "/staff");
    expect(
      await screen.findByText("Fixture Customer", { exact: false }),
    ).toBeVisible();
    expect(screen.getByText("Providers awaiting review")).toBeVisible();
    expect(screen.queryByText("Appointments today")).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Mark resolved" }),
    ).not.toBeInTheDocument();
    expect(
      request.mock.calls.every((call) => typeof call[2] === "function"),
    ).toBe(true);
  });
  it("does not show an empty account when the queue fails", async () => {
    request.mockRejectedValue(new Error("Network unavailable"));
    renderStaff(<StaffApplications />);
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Provider queue could not load",
    );
    expect(
      screen.queryByText("No providers in this queue."),
    ).not.toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Retry provider queue" }),
    ).toBeEnabled();
  });
  it("opens a direct detail and preserves filters when returning", async () => {
    const { router } = renderStaff(
      <StaffApplications />,
      `/staff?section=providers&status=pending&q=Fixture&record=${id}&cursor=page-two`,
    );
    await waitFor(() =>
      expect(
        screen.getByRole("heading", { name: "Fixture Workshop" }),
      ).toBeVisible(),
    );
    expect(
      screen.queryByRole("button", { name: "Review provider" }),
    ).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Back to providers" }));
    await waitFor(() =>
      expect(router.state.location.search).toMatchObject({
        status: "pending",
        q: "Fixture",
        cursor: "page-two",
      }),
    );
    expect(
      await screen.findByRole("button", { name: "Review provider" }),
    ).toBeVisible();
    await act(async () => {
      router.history.back();
    });
    await waitFor(() =>
      expect(
        screen.getByRole("button", { name: "Back to providers" }),
      ).toBeVisible(),
    );
  });
  it("shows an inaccessible direct record as an error with recovery", async () => {
    request.mockRejectedValue(new Error("Record not found"));
    renderStaff(<StaffApplications />, `/staff?section=providers&record=${id}`);
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "no longer accessible",
    );
    expect(screen.queryByText("Approve application")).not.toBeInTheDocument();
  });
  it("retains cursor navigation in the URL", async () => {
    request.mockResolvedValue({
      items: [application],
      nextCursor: "next/cursor",
    });
    const { router } = renderStaff(<StaffApplications />);
    fireEvent.click(await screen.findByRole("button", { name: "Next page" }));
    await waitFor(() =>
      expect(router.state.location.search).toMatchObject({
        cursor: "next/cursor",
      }),
    );
    fireEvent.click(await screen.findByRole("button", { name: "First page" }));
    await waitFor(() =>
      expect(router.state.location.search.cursor).toBeUndefined(),
    );
  });
  it("keeps restricted staff content outside non-admin access", async () => {
    auth.staff = false;
    renderStaff(<StaffApplications />);
    expect(
      await screen.findByRole("heading", { name: "Staff access required" }),
    ).toBeVisible();
    expect(request).not.toHaveBeenCalled();
    expect(
      screen.queryByRole("navigation", { name: "Staff workspace" }),
    ).not.toBeInTheDocument();
  });
  it("separates notification operations and image management from daily work", async () => {
    renderStaff(<StaffApplications />);
    const navs = await screen.findAllByRole("navigation", {
      name: "Staff workspace",
    });
    fireEvent.click(within(navs[0]!).getByRole("button", { name: "Settings" }));
    expect(
      await screen.findByRole("heading", { name: "Notification delivery" }),
    ).toBeVisible();
    expect(
      screen.getByRole("heading", { name: "Site images", level: 2 }),
    ).toBeVisible();
    expect(screen.queryByText("Provider applications")).not.toBeInTheDocument();
  });
});

it("offers Delete listing for approved and published provider records", async () => {
  request.mockResolvedValue({ items: [{ ...application, status: "approved", publication: { published: true, revision: 1, slug: "fixture", feeExempt: false } }], nextCursor: null });
  renderStaff(<StaffApplications/>, "/staff?section=providers&status=approved");
  expect(await screen.findByRole("button", { name: "Delete listing", exact: true })).toBeVisible();
});
