import { expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { OwnerCatalogue } from "../src/components/owner-catalogue";
import { businessRequest } from "../src/lib/business-api";
vi.mock("../src/lib/business-api", async (original) => ({
  ...(await original<typeof import("../src/lib/business-api")>()),
  businessRequest: vi.fn(),
}));
it("adds products and services to the selected business and retains a separate business profile", async () => {
  const id = "12345678-1234-4234-8234-123456789012";
  const base = {
    businessId: id,
    version: 1,
    status: "draft",
    media: [],
    events: [],
  };
  vi.mocked(businessRequest).mockImplementation(async (path) =>
    path.startsWith("/businesses")
      ? { items: [{ id, name: "Supplies" }], nextCursor: null }
      : {
          items: [
            { ...base, id, payload: { type: "online", name: "Supplies" } },
            {
              ...base,
              id: "12345678-1234-4234-8234-123456789013",
              payload: {
                type: "product",
                name: "5W30 oil",
                item: { price: 230000, unit: "pack" },
              },
            },
          ],
          nextCursor: null,
        },
  );
  render(
    <OwnerCatalogue
      session={{ staff: false, scope: "owner", getToken: async () => "test" }}
    />,
  );
  await screen.findByText("5W30 oil");
  expect(
    screen.getByRole("heading", { name: "Business profile" }),
  ).toBeInTheDocument();
  expect(screen.getByRole("link", { name: "Add product" })).toHaveAttribute(
    "href",
    `/products/new?business=${id}&type=product`,
  );
  expect(screen.getByRole("link", { name: "Add service" })).toHaveAttribute(
    "href",
    `/products/new?business=${id}&type=service`,
  );
  expect(screen.getAllByRole("article")).toHaveLength(1);
});
