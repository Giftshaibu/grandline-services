import { beforeEach, expect, it, vi } from "vitest";
import {
  fireEvent,
  render,
  screen,
  within,
  waitFor,
} from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { HomeCatalogue } from "../src/components/home-catalogue";
import { loadHomeCatalogue } from "../src/lib/home-catalogue";
import { directory } from "../src/lib/directory";
vi.mock("../src/lib/directory", () => ({
  directory: { supported: true, list: vi.fn() },
}));
const empty = {
  state: "ready",
  data: { items: [], nextCursor: null },
} as const;
const client = () =>
  new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: 0 } } });
function show() {
  const queryClient = client();
  render(
    <QueryClientProvider client={queryClient}>
      <HomeCatalogue />
    </QueryClientProvider>,
  );
  return queryClient;
}

import { shops } from "../src/lib/shops";
import { entry } from "./fixtures";
import { shopSchema } from "../src/lib/contracts";
vi.mock("../src/lib/shops", () => ({
  shops: { supported: true, list: vi.fn() },
}));
const shop = shopSchema.parse({ ...entry, slug: "fixture-shop" });
beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(shops.list).mockResolvedValue(empty);
  vi.mocked(directory.list).mockResolvedValue(empty);
});
it("keeps both empty categories and their listing and browse links", async () => {
  show();
  await waitFor(() =>
    expect(screen.getAllByText("No listings yet.")).toHaveLength(2),
  );
  expect(
    screen.getByRole("link", { name: "View all automotive shops" }),
  ).toHaveAttribute("href", "/shops");
  expect(
    screen.getByRole("link", { name: "View all service providers" }),
  ).toHaveAttribute("href", "/providers");
  expect(
    screen
      .getAllByRole("link", { name: "Be the first to list →" })
      .every((a) => a.getAttribute("href") === "/list-your-business"),
  ).toBe(true);
  expect(screen.queryByText(/coming soon/i)).not.toBeInTheDocument();
});
it("preserves supplied ordering, caps each category at six and retains review labels", async () => {
  vi.mocked(shops.list).mockResolvedValue({
    state: "ready",
    data: {
      items: Array.from({ length: 8 }, (_, i) => ({
        ...shop,
        id: String(i),
        slug: "shop-" + i,
        name: "Shop " + i,
        reviewStatus: "pending" as const,
      })),
      nextCursor: "more",
    },
  });
  vi.mocked(directory.list).mockResolvedValue({
    state: "ready",
    data: {
      items: Array.from({ length: 8 }, (_, i) => ({
        ...entry,
        id: String(i),
        slug: "provider-" + i,
        name: "Provider " + i,
        reviewStatus: "pending" as const,
      })),
      nextCursor: null,
    },
  });
  show();
  expect(await screen.findByRole("link", { name: "Shop 0" })).toHaveAttribute(
    "href",
    "/shops/shop-0",
  );
  await screen.findByRole("link", { name: "Provider 5" });
  expect(screen.queryByText("Shop 6")).not.toBeInTheDocument();
  expect(screen.queryByText("Provider 6")).not.toBeInTheDocument();
  expect(screen.getAllByText("Pending review")).toHaveLength(12);
  expect(
    within(
      screen.getByRole("region", { name: "Automotive shops" }),
    ).getAllByRole("article"),
  ).toHaveLength(6);
});
it("isolates failed shops from providers and retries only the failed section", async () => {
  vi.mocked(shops.list)
    .mockResolvedValueOnce({ state: "error", reason: "network" })
    .mockResolvedValue(empty);
  vi.mocked(directory.list).mockResolvedValue({
    state: "ready",
    data: { items: [entry], nextCursor: null },
  });
  show();
  const alert = await screen.findByRole("alert");
  expect(await screen.findByRole("link", { name: entry.name })).toBeVisible();
  fireEvent.click(within(alert).getByRole("button", { name: "Try again" }));
  await waitFor(() =>
    expect(screen.queryByRole("alert")).not.toBeInTheDocument(),
  );
  expect(shops.list).toHaveBeenCalledTimes(2);
  expect(directory.list).toHaveBeenCalledTimes(1);
});
it("distinguishes loading and unavailable categories from zero results", async () => {
  vi.mocked(shops.list).mockImplementation(() => new Promise(() => {}));
  vi.mocked(directory.list).mockResolvedValue({ state: "unavailable" });
  show();
  expect(
    await screen.findByText("Listings are temporarily unavailable."),
  ).toBeVisible();
  expect(screen.getByText("Loading listings…")).toBeVisible();
  expect(screen.queryByText("No listings yet.")).not.toBeInTheDocument();
});
it("serializes prefetched listings into SSR and survives one rejected loader query", async () => {
  vi.mocked(shops.list).mockRejectedValue(new Error("offline"));
  vi.mocked(directory.list).mockResolvedValue({
    state: "ready",
    data: { items: [entry], nextCursor: null },
  });
  const initial = await loadHomeCatalogue(client());
  const fresh = client();
  const html = renderToString(
    <QueryClientProvider client={fresh}>
      <HomeCatalogue initial={initial} />
    </QueryClientProvider>,
  );
  expect(html).toContain(entry.name);
  expect(html).toContain("These listings couldn’t load.");
  expect(html).not.toContain("Loading listings");
});
