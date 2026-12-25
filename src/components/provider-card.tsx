import { CatalogueCard } from "@grandline/ui";
import type { Entry } from "../lib/contracts";
import { serviceLabel } from "../lib/business-application";
export function ProviderCard({ entry }: { entry: Entry }) {
  return (
    <CatalogueCard
      href={`/providers/${encodeURIComponent(entry.slug)}`}
      title={entry.name}
      image={entry.images[0]}
      status={entry.reviewStatus === "pending" ? "Pending review" : undefined}
      meta={entry.location}
      facts={[entry.categories.map(serviceLabel).join(" · ")]}
    />
  );
}
