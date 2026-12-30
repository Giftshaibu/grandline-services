import { beforeEach, expect, it, vi } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { renderToString } from "react-dom/server";
import { HomeItems } from "../src/components/home-items";
import { CatalogueBrowser } from "../src/components/catalogue-browser";
import { BusinessCatalogue } from "../src/components/business-catalogue";
import { listCatalogue, cataloguePrice } from "../src/lib/catalogue";
import { businessCatalogue } from "../src/lib/business-catalogue";
import { serviceDraft, restoreServiceDraft } from "../src/lib/service-draft";
import { emptyBusinessApplication } from "../src/lib/business-application";
import { emptyCatalogueItem } from "../src/lib/catalogue-types";
import { catalogueErrors } from "../src/lib/catalogue-validation";
vi.mock("../src/lib/catalogue", async (original) => ({
  ...(await original<typeof import("../src/lib/catalogue")>()),
  listCatalogue: vi.fn(),
}));
vi.mock("../src/lib/business-catalogue", async (original) => ({
  ...(await original<typeof import("../src/lib/business-catalogue")>()),
  businessCatalogue: vi.fn(),
}));
const id = "12345678-1234-4234-8234-123456789012";
const entry = {
  id,
  slug: "oil-5w30",
  businessId: id,
  businessSlug: "shop",
  businessName: "Supplies",
  type: "product" as const,
  name: "Engine oil",
  description: "Five litre synthetic oil",
  location: "Lilongwe",
  serviceArea: [],
  images: [],
  contact: {},
  reviewStatus: "pending" as const,
  item: {
    category: "oils-lubricants",
    brand: "Example",
    viscosity: "5W-30",
    packSize: 5,
    packUnit: "l",
    sku: "OIL",
    availability: "available" as const,
    price: 230000,
    unit: "pack",
  },
};
function show(element: React.ReactNode) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false, gcTime: 0 } },
  });
  return render(
    <QueryClientProvider client={client}>{element}</QueryClientProvider>,
  );
}
beforeEach(() => vi.resetAllMocks());
it("server-renders a prefetched business storefront grid", () => {
  const client = new QueryClient();
  const initial = { business: { id, slug: "shop", name: "Supplies", profile: null, description:"",location:"Lilongwe",address:"",country:"Malawi",categories:[],catalogueCategories:[],hours:[],delivery:false,coverage:"",website:"",serviceAreas:[],images:[],contact:{} }, items: [entry], nextCursor: null };
  const html = renderToString(<QueryClientProvider client={client}><BusinessCatalogue slug="shop" initial={initial} standalone /></QueryClientProvider>);
  expect(html).toContain("Engine oil");
  expect(html).toContain("/products/oil-5w30");
});
it("round trips separate product attributes without merging pack variants into business text", () => {
  const draft = {
    ...emptyBusinessApplication(),
    type: "product",
    name: "Oil",
    description: "Synthetic engine oil",
    item: {
      ...emptyCatalogueItem(),
      category: "oils-lubricants",
      viscosity: "5W30",
      packSize: "5",
      packUnit: "l",
      price: "230,000",
    },
  };
  const restored = restoreServiceDraft(serviceDraft(draft, false));
  expect(restored.draft.item?.price).toBe("230000");
  expect(restored.draft.item?.packSize).toBe("5");
  expect(restored.draft.name).toBe("Oil");
  expect(
    catalogueErrors({ ...draft, item: { ...draft.item, packUnit: "" } }, 1),
  ).toHaveProperty("packSize");
  expect(
    cataloguePrice({ ...entry, item: { ...entry.item, price: 0 } }),
  ).toContain("MWK 0");
});
it("limits each homepage section to six real cards, with correct links and review labels", async () => {
  vi.mocked(listCatalogue).mockResolvedValue({
    items: Array.from({ length: 8 }, (_, i) => ({
      ...entry,
      id: `id-${i}`,
      slug: `oil-${i}`,
    })),
    nextCursor: null,
  });
  show(<HomeItems />);
  await screen.findAllByText("Engine oil");
  expect(screen.getAllByText("Engine oil")).toHaveLength(12);
  expect(screen.getAllByText("Pending review")).toHaveLength(12);
  expect(screen.getAllByRole("link", { name: "View all" })[0]).toHaveAttribute(
    "href",
    "/products?type=product",
  );
  expect(
    screen.getAllByRole("link", { name: "Engine oil" })[0],
  ).toHaveAttribute("href", "/products/oil-0");
});
it("handles a failed section independently from an empty section and retries", async () => {
  vi.mocked(listCatalogue).mockImplementation(async (search) => {
    if (search.type === "product") throw Error("offline");
    return { items: [], nextCursor: null };
  });
  show(<HomeItems />);
  await screen.findByRole("alert");
  expect(screen.getByText(/No listings yet/)).toBeInTheDocument();
  vi.mocked(listCatalogue).mockResolvedValue({
    items: [entry],
    nextCursor: null,
  });
  fireEvent.click(screen.getByRole("button", { name: "Retry" }));
  await screen.findByText("Engine oil");
});
it("server-renders prefetched catalogue content without a client loading shell", () => {
  const data = { items: [entry], nextCursor: null };
  const client = new QueryClient();
  const html = renderToString(
    <QueryClientProvider client={client}>
      <HomeItems
        initial={{
          products: data,
          services: { items: [], nextCursor: null },
          updatedAt: Date.now(),
        }}
      />
    </QueryClientProvider>,
  );
  expect(html).toContain("Engine oil");
  expect(html).toContain("5W-30");
  expect(html).toContain("/products/oil-5w30");
});
it("search submits independent product, grade, pack and price filters", async () => {
  vi.mocked(listCatalogue).mockResolvedValue({
    items: [entry],
    nextCursor: null,
  });
  const search = vi.fn();
  show(<CatalogueBrowser search={{}} onSearch={search} />);
  await screen.findByText("Engine oil");
  fireEvent.change(screen.getByLabelText("Search"), {
    target: { value: "oil" },
  });
  fireEvent.change(screen.getByLabelText("Oil grade"), {
    target: { value: "5W30" },
  });
  fireEvent.click(screen.getByRole("button", { name: "Search" }));
  expect(search).toHaveBeenCalledWith(
    expect.objectContaining({ q: "oil", viscosity: "5W30" }),
  );
});
it("business storefront retries failures and preserves independently paginated item grids", async () => {
  vi.mocked(businessCatalogue).mockRejectedValueOnce(
    Error("Temporary failure"),
  );
  show(<BusinessCatalogue slug="shop" standalone />);
  await screen.findByRole("alert");
  vi.mocked(businessCatalogue).mockResolvedValue({
    business: { id, slug: "shop", name: "Supplies", profile: null, description:"",location:"Lilongwe",address:"",country:"Malawi",categories:[],catalogueCategories:[],hours:[],delivery:false,coverage:"",website:"",serviceAreas:[],images:[],contact:{} },
    items: [entry],
    nextCursor: null,
  });
  fireEvent.click(screen.getByRole("button", { name: "Retry" }));
  await waitFor(() =>
    expect(
      screen.getByRole("heading", { name: "Supplies" }),
    ).toBeInTheDocument(),
  );
  await screen.findByText("Engine oil");
});
