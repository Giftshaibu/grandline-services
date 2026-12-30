import { Button, CatalogueGrid, SectionHeading } from "@grandline/ui";
import { useQuery } from "@tanstack/react-query";
import { homeItemsOptions, type HomeItemsData } from "../lib/home-items";
import { ProductCard } from "./catalogue-card";
export function HomeItems({ initial }: { initial?: HomeItemsData }) {
  return (
    <div className="wrap">
      <Items type="product" initial={initial} />
      <Items type="service" initial={initial} />
    </div>
  );
}
function Items({
  type,
  initial,
}: {
  type: "product" | "service";
  initial?: HomeItemsData | undefined;
}) {
  const data = type === "product" ? initial?.products : initial?.services;
  const query = useQuery({
    ...homeItemsOptions(type),
    ...(data
      ? { initialData: data, initialDataUpdatedAt: initial!.updatedAt }
      : {}),
  });
  const items = query.data?.items.slice(0, 6) ?? [];
  return (
    <section className="section">
      <SectionHeading
        title={
          type === "product" ? "Products & supplies" : "Automotive services"
        }
        action={<a href={`/products?type=${type}`}>View all</a>}
      />
      {query.isPending && <p role="status">Loading listings…</p>}
      {query.isError && (
        <p role="alert">
          Listings could not load.{" "}
          <Button variant="text" onClick={() => void query.refetch()}>
            Retry
          </Button>
        </p>
      )}
      {!query.isPending && !query.isError && !items.length && (
        <p>
          No listings yet. <a href="/my-businesses">Add a listing</a>.
        </p>
      )}
      <CatalogueGrid>
        {items.map((entry) => (
          <ProductCard key={entry.id} entry={entry} />
        ))}
      </CatalogueGrid>
    </section>
  );
}
