import { MarketplaceCard } from "@grandline/ui/marketplace-card";
import Location01Icon from "@hugeicons/core-free-icons/Location01Icon";
import Shield01Icon from "@hugeicons/core-free-icons/Shield01Icon";
import PackageSearchIcon from "@hugeicons/core-free-icons/PackageSearchIcon";
import {
  availabilityLabel,
  cataloguePrice,
  type CatalogueEntry,
} from "../lib/catalogue";
export function ProductCard({ entry }: { entry: CatalogueEntry }) {
  const item = entry.item;
  return (
    <MarketplaceCard
      href={`/products/${encodeURIComponent(entry.slug)}`}
      title={entry.name}
      image={entry.images[0]}
      status={entry.reviewStatus === "pending" ? "Pending review" : undefined}
      meta={entry.businessName}
      price={cataloguePrice(entry)}
      namespace="services"
      reference={{ id: entry.id, slug: entry.slug, kind: entry.type }}
      facts={[
        { label: "Location", value: entry.location, icon: Location01Icon },
        {
          label: "Availability",
          value: availabilityLabel[item.availability],
          icon: Shield01Icon,
        },
        !!(item.brand || item.viscosity) && {
          label: "Product",
          value: [item.brand, item.viscosity].filter(Boolean).join(" · "),
          icon: PackageSearchIcon,
        },
        item.packSize !== null && {
          label: "Pack size",
          value: `${item.packSize} ${item.packUnit}`,
          icon: PackageSearchIcon,
        },
      ]}
    />
  );
}
