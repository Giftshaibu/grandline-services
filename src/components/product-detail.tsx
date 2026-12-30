import { Button } from "@grandline/ui";
import {
  MarketplaceDetail,
  IconFacts,
  DetailSection,
  Specifications,
  Description,
} from "@grandline/ui/marketplace-detail";
import { ListingControls } from "@grandline/ui/marketplace-card";
import Location01Icon from "@hugeicons/core-free-icons/Location01Icon";
import Shield01Icon from "@hugeicons/core-free-icons/Shield01Icon";
import Store01Icon from "@hugeicons/core-free-icons/Store01Icon";
import { ListingGallery } from "@grandline/ui/images";
import { useQuery } from "@tanstack/react-query";
import {
  catalogueDetail,
  cataloguePrice,
  availabilityLabel,
  type CatalogueEntry,
} from "../lib/catalogue";
import { useEnquiry } from "./enquiry";
export function ProductDetail({
  slug,
  initial,
}: {
  slug: string;
  initial?: CatalogueEntry | null;
}) {
  const query = useQuery({
    queryKey: ["catalogue-item", slug],
    queryFn: ({ signal }) => catalogueDetail(slug, signal),
    retry: false,
    ...(initial ? { initialData: initial, staleTime: 60000 } : {}),
  });
  const entry = query.data,
    enquiry = useEnquiry(entry?.id);
  if (!entry)
    return (
      <section className="wrap section">
        {query.isPending ? (
          <p role="status">Loading listing…</p>
        ) : (
          <p role="alert">
            {query.error?.message}{" "}
            <Button variant="text" onClick={() => void query.refetch()}>
              Retry
            </Button>
          </p>
        )}
      </section>
    );
  const item = entry.item;
  return (
    <section className="wrap section">
      <MarketplaceDetail
        breadcrumb={
          <nav className="breadcrumb" aria-label="Breadcrumb">
            <a href="/products">Products & services</a>
            <span>/</span>
            <a href={`/businesses/${entry.businessSlug}`}>
              {entry.businessName}
            </a>
          </nav>
        }
        gallery={<ListingGallery images={entry.images} name={entry.name} />}
        title={entry.name}
        meta={entry.location}
        status={entry.reviewStatus === "pending" ? "Pending review" : undefined}
        price={cataloguePrice(entry)}
        contact={entry.contact}
        enquiry={enquiry.button}
        controls={
          <div className="relative flex gap-2">
            <ListingControls
              namespace="services"
              reference={{ id: entry.id, slug: entry.slug, kind: entry.type }}
            />
            <a className="button secondary" href="/saved">
              Saved
            </a>
            <a className="button secondary" href="/compare">
              Compare
            </a>
          </div>
        }
      >
        <IconFacts
          items={[
            {
              label: "Business",
              value: (
                <a
                  href={`/businesses/${encodeURIComponent(entry.businessSlug)}`}
                >
                  {entry.businessName}
                </a>
              ),
              icon: Store01Icon,
            },
            { label: "Location", value: entry.location, icon: Location01Icon },
            {
              label: "Availability",
              value: availabilityLabel[item.availability],
              icon: Shield01Icon,
            },
          ]}
        />
        <DetailSection
          title={
            entry.type === "service"
              ? "About this service"
              : "About this product"
          }
        >
          <Description text={entry.description} />
        </DetailSection>
        <Specifications
          groups={[
            {
              title: "Overview",
              items: [
                ["Business", entry.businessName],
                ["Location", entry.location],
                ["Availability", availabilityLabel[item.availability]],
              ],
            },
            {
              title: "Product details",
              items: [
                !!item.brand && ["Brand", item.brand],
                !!item.viscosity && ["Oil grade", item.viscosity],
                item.packSize !== null && [
                  "Pack size",
                  `${item.packSize} ${item.packUnit}`,
                ],
                !!item.sku && ["SKU / part number", item.sku],
              ],
            },
          ]}
        />
      </MarketplaceDetail>
      {enquiry.dialog}
    </section>
  );
}
