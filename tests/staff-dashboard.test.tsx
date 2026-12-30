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
    await renderStaff(<StaffApplications />, "/staff");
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
    await renderStaff(<StaffApplications />);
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
  it("keeps the reference and decision guidance out of the provider row", async () => {
    await renderStaff(<StaffApplications />);
    const review = await screen.findByRole("link", { name: /Fixture Workshop Pending/ });
    const row = screen.getByRole("listitem");
    expect(within(row).getByText("Fixture Workshop")).toBeVisible();
    expect(within(row).getByText("Pending")).toBeVisible();
    expect(within(row).getAllByRole("link")).toHaveLength(1);
    expect(within(row).queryAllByRole("button")).toHaveLength(0);
    expect(review).toHaveAttribute("href", expect.stringContaining(id));
    expect(row.querySelector(".staff-reference")).toBeNull();
    for (const reference of within(row).queryAllByText(id))
      expect(reference).not.toBeVisible();
    expect(screen.getByRole("button", { name: "Listings" })).toHaveAttribute("aria-current", "page");
    expect(screen.queryByText(/Approval does not publish/)).not.toBeInTheDocument();
    fireEvent.click(review);
    const approve = await screen.findByRole("button", { name: "Approve application" });
    const detail = within(screen.getByRole("article"));
    expect(detail.getByText(id)).not.toBeVisible();
    expect(detail.getAllByText("Fixture Workshop", { selector: "h2, dd" })).toHaveLength(1);
    expect(detail.queryByText(/Publication:/)).not.toBeInTheDocument();
    expect(screen.getByText("No photos")).toBeVisible();
    expect(screen.getByRole("button", { name: "Edit listing" }).closest("header")).toContainElement(
      screen.getByRole("button", { name: "Refresh provider" }),
    );
    expect(approve.parentElement).toContainElement(
      screen.getByRole("button", { name: "Force approve and publish" }),
    );
    expect(screen.getByText("Application audit history").closest("details")?.nextElementSibling).toContainElement(
      screen.getByRole("button", { name: "Delete listing" }),
    );
    expect(within(approve.parentElement!).getByText(/Approval does not publish/)).toBeVisible();
  });
  it("opens a direct detail and preserves filters when returning", async () => {
    const { router } = await renderStaff(
      <StaffApplications />,
      `/staff?section=providers&status=pending&q=Fixture&record=${id}&cursor=page-two`,
    );
    await waitFor(() =>
      expect(
        screen.getByRole("heading", { name: "Fixture Workshop" }),
      ).toBeVisible(),
    );
    expect(
      screen.queryByRole("link", { name: /Fixture Workshop Pending/ }),
    ).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("link", { name: "Back to providers" }));
    await waitFor(() =>
      expect(router.state.location.search).toMatchObject({
        status: "pending",
        q: "Fixture",
        cursor: "page-two",
      }),
    );
    expect(
      await screen.findByRole("link", { name: /Fixture Workshop Pending/ }),
    ).toBeVisible();
    await act(async () => {
      router.history.back();
    });
    await waitFor(() =>
      expect(
        screen.getByRole("link", { name: "Back to providers" }),
      ).toBeVisible(),
    );
  });
  it("shows an inaccessible direct record as an error with recovery", async () => {
    request.mockRejectedValue(new Error("Record not found"));
    await renderStaff(<StaffApplications />, `/staff?section=providers&record=${id}`);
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
    const { router } = await renderStaff(<StaffApplications />);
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
    await renderStaff(<StaffApplications />);
    expect(
      await screen.findByRole("heading", { name: "Staff access required" }),
    ).toBeVisible();
    expect(request).not.toHaveBeenCalled();
    expect(
      screen.queryByRole("navigation", { name: "Staff workspace" }),
    ).not.toBeInTheDocument();
  });
  it("separates notification operations and image management from daily work", async () => {
    await renderStaff(<StaffApplications />);
    const navs = await screen.findAllByRole("navigation", {
      name: "Staff workspace",
    });
    fireEvent.click(within(navs[0]!).getByRole("button", { name: "Site images & settings" }));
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
  const approved = { ...application, status: "approved", publication: { published: true, revision: 1, slug: "fixture", feeExempt: false } };
  request.mockResolvedValueOnce({items:[approved],nextCursor:null}).mockResolvedValueOnce({application:approved});
  await renderStaff(<StaffApplications/>, "/staff?section=providers&status=approved");
  fireEvent.click(await screen.findByRole("link", {name: /Fixture Workshop Approved/}));
  expect(await screen.findByRole("button", { name: "Delete listing", exact: true })).toBeVisible();
});
