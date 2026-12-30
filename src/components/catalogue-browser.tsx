import { CatalogueGrid, CatalogueResultsLayout, Button } from "@grandline/ui";
import { RegionSelect } from "@grandline/ui/location";
import { useInfiniteQuery } from "@tanstack/react-query";
import { categories } from "../lib/categories";
import {
  catalogueSearch,
  listCatalogue,
  type CatalogueSearch,
} from "../lib/catalogue";
import { ProductCard } from "./catalogue-card";
export function CatalogueBrowser({
  search,
  onSearch,
  initial,
}: {
  search: CatalogueSearch;
  initial?: Awaited<ReturnType<typeof listCatalogue>> | null;
  onSearch: (search: CatalogueSearch) => void;
}) {
  const query = useInfiniteQuery({
    queryKey: ["business-catalogue", search],
    initialPageParam: undefined as string | undefined,
    queryFn: ({ pageParam, signal }) =>
      listCatalogue(search, pageParam, signal),
    getNextPageParam: (page) => page.nextCursor ?? undefined,
    staleTime: 60000,
    refetchOnWindowFocus: true,
    retry: false,
    ...(initial
      ? { initialData: { pages: [initial], pageParams: [undefined] } }
      : {}),
  });
  const entries = query.data?.pages.flatMap((page) => page.items) ?? [];
  return (
    <section className="wrap section">
      <div className="owner-heading">
        <h1 className="directory-title">Products & services</h1>
        <a href="/providers">Businesses</a>
      </div>
      <CatalogueResultsLayout
        filters={
          <form
            className="space-y-4"
            key={JSON.stringify(search)}
            onSubmit={(event) => {
              event.preventDefault();
              onSearch(
                catalogueSearch(
                  Object.fromEntries(new FormData(event.currentTarget)),
                ),
              );
            }}
          >
            <label className="field">
              <span>Search</span>
              <input
                name="q"
                defaultValue={search.q}
                placeholder="Oil, brake pads or diagnostics"
                maxLength={120}
              />
            </label>
            <label className="field">
              <span>Listing type</span>
              <select name="type" defaultValue={search.type ?? ""}>
                <option value="">Products & services</option>
                <option value="product">Products</option>
                <option value="service">Services</option>
              </select>
            </label>
            <label className="field">
              <span>Category</span>
              <select name="category" defaultValue={search.category ?? ""}>
                <option value="">All categories</option>
                {categories
                  .filter((row) => !search.type || row[3] === search.type)
                  .map(([value, label]) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ))}
              </select>
            </label>
            <RegionSelect initial={search.region} />
            <label className="field">
              <span>Location</span>
              <input
                name="location"
                defaultValue={search.location}
                maxLength={120}
              />
            </label>
            <label className="field">
              <span>Brand</span>
              <input name="brand" defaultValue={search.brand} maxLength={120} />
            </label>
            <label className="field">
              <span>Oil grade</span>
              <input
                name="viscosity"
                defaultValue={search.viscosity}
                placeholder="5W-30"
                maxLength={20}
              />
            </label>
            <label className="field">
              <span>Pack size</span>
              <input
                name="packSize"
                type="number"
                min="0.001"
                step="any"
                defaultValue={search.packSize}
              />
            </label>
            <label className="field">
              <span>Pack unit</span>
              <select name="packUnit" defaultValue={search.packUnit ?? ""}>
                <option value="">All units</option>
                {["l", "ml", "kg", "g", "item", "pair", "set"].map((unit) => (
                  <option key={unit} value={unit}>
                    {unit}
                  </option>
                ))}
              </select>
            </label>
            <label className="field">
              <span>Minimum price (MWK)</span>
              <input
                name="minPrice"
                type="number"
                min="0"
                step="1"
                defaultValue={search.minPrice}
              />
            </label>
            <label className="field">
              <span>Maximum price (MWK)</span>
              <input
                name="maxPrice"
                type="number"
                min="0"
                step="1"
                defaultValue={search.maxPrice}
              />
            </label>
            {search.business && (
              <input type="hidden" name="business" value={search.business} />
            )}
            <Button type="submit">Search</Button>
            <a href="/products">Clear search</a>
          </form>
        }
      >
        {query.isPending && <p role="status">Loading products and services…</p>}
        {query.isError && (
          <p role="alert">
            {query.error.message}{" "}
            <Button variant="text" onClick={() => void query.refetch()}>
              Retry
            </Button>
          </p>
        )}
        {query.data && !query.isError && !entries.length && (
          <p>No products or services match this search.</p>
        )}
        <CatalogueGrid>
          {entries.map((entry) => (
            <ProductCard key={entry.id} entry={entry} />
          ))}
        </CatalogueGrid>
        {query.hasNextPage && (
          <Button
            variant="secondary"
            disabled={query.isFetchingNextPage}
            onClick={() => void query.fetchNextPage()}
          >
            Load more
          </Button>
        )}
      </CatalogueResultsLayout>
    </section>
  );
}
