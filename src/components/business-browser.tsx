import { useSearch, useNavigate } from "@tanstack/react-router";
import { RegionSelect } from "@grandline/ui/location";
import { categories } from "../lib/categories";
import { useInfiniteQuery } from "@tanstack/react-query";
import { z } from "zod";
import { Button, CatalogueGrid } from "@grandline/ui";
import { MarketplaceCard } from "@grandline/ui/marketplace-card";
import Location01Icon from "@hugeicons/core-free-icons/Location01Icon";
import { businessCatalogueSchema } from "../lib/business-catalogue";
import { apiBaseUrl } from "../lib/config";
const page = z.object({
  items: z.array(
    businessCatalogueSchema.shape.business.extend({ listingCount: z.number() }),
  ),
  nextCursor: z.string().nullable(),
});
export function BusinessBrowser() {
  const search = useSearch({ strict: false }) as {
    q?: string;
    category?: string;
    location?: string;
    region?: string;
    type?: string;
  };
  const navigate = useNavigate();
  const q = search.q ?? "";
  const query = useInfiniteQuery({
    queryKey: ["public-businesses", "services", search],
    initialPageParam: undefined as string | undefined,
    queryFn: async ({ pageParam, signal }) => {
      if (!apiBaseUrl)
        throw new Error("Business browsing is temporarily unavailable.");
      const response = await fetch(
        `${apiBaseUrl}/api/v1/services/businesses?${new URLSearchParams({ ...Object.fromEntries(Object.entries(search).filter(([, value]) => !!value)), ...(pageParam ? { cursor: pageParam } : {}) })}`,
        { signal },
      );
      if (!response.ok)
        throw new Error("Businesses could not load. Please retry.");
      return page.parse(await response.json());
    },
    getNextPageParam: (value) => value.nextCursor ?? undefined,
    retry: false,
    staleTime: 60000,
  });
  return (
    <section className="wrap section">
      <h1 className="directory-title">Businesses</h1>
      <form
        className="mb-6 flex flex-wrap items-end gap-3"
        onSubmit={(event) => {
          event.preventDefault();
          const fields = new FormData(event.currentTarget);
          void navigate({
            to: "/businesses",
            search: Object.fromEntries(
              [...fields]
                .map(([key, value]) => [key, String(value)])
                .filter(([, value]) => !!value),
            ),
          });
        }}
        key={JSON.stringify(search)}
      >
        <label className="field">
          <span>Find a business</span>
          <input
            name="q"
            type="search"
            defaultValue={q}
            maxLength={120}
          />
        </label>
        <label className="field">
          <span>Business category</span>
          <select name="category" defaultValue={search.category ?? ""}>
            <option value="">All categories</option>
            {categories.map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </label>
        <RegionSelect initial={search.region} />
        <label className="field">
          <span>Location</span>
          <input name="location" defaultValue={search.location ?? ""} />
        </label>
        <Button type="submit">Find businesses</Button>
        <a href="/businesses">Clear filters</a>
      </form>
      {query.isPending && <p role="status">Loading businesses…</p>}
      {query.isError && (
        <p role="alert">
          {query.error.message}
          <Button variant="text" onClick={() => void query.refetch()}>
            Retry
          </Button>
        </p>
      )}
      {query.data && !query.data.pages[0]?.items.length && (
        <p>No businesses found.</p>
      )}
      <p className="criteria">
        Businesses matching your search. Catalogue availability is shown
        separately.
      </p>
      <CatalogueGrid>
        {query.data?.pages
          .flatMap((value) => value.items)
          .map((business) => (
            <MarketplaceCard
              key={business.id}
              href={`/businesses/${encodeURIComponent(business.slug)}`}
              title={business.name}
              image={business.images[0]}
              meta={
                business.listingCount
                  ? `${business.listingCount} catalogue listings`
                  : "Business profile · no catalogue items yet"
              }
              facts={[
                !!business.location && {
                  label: "Location",
                  value: business.location,
                  icon: Location01Icon,
                },
              ]}
            />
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
    </section>
  );
}
