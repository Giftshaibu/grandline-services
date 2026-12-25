import { CatalogueCard } from "@grandline/ui";
import type { Shop } from "../lib/contracts";
export function ShopCard({ shop }: { shop: Shop }) {
  return (
    <CatalogueCard
      href={`/shops/${encodeURIComponent(shop.slug)}`}
      title={shop.name}
      image={shop.images[0]}
      status={shop.reviewStatus === "pending" ? "Pending review" : undefined}
      meta={shop.location}
    />
  );
}
