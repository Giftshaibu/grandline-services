import { BusinessCatalogue } from "./business-catalogue";
import { ListingGallery } from "@grandline/ui/images";
import { DetailFacts } from "@grandline/ui";
import { MarketplaceDetail, IconFacts, DetailSection, Description, Specifications } from "@grandline/ui/marketplace-detail";
import Location01Icon from "@hugeicons/core-free-icons/Location01Icon";
import Store01Icon from "@hugeicons/core-free-icons/Store01Icon";
import type { ReactNode } from "react";
import { ShopStock } from "./shop-stock";
import { liveServices } from "../lib/config";
import type { Shop } from "../lib/contracts";
import { ecosystem } from "../lib/config";
export function ShopProfile({
  shop,
  actions,
}: {
  shop: Shop;
  actions?: ReactNode;
}) {
  const hub = ecosystem.find((item) => item.label === "Auto Hub")?.url;
  return (
    <>
    <MarketplaceDetail
      gallery={<ListingGallery images={shop.images} name={shop.name} />}
      status={shop.reviewStatus === "pending" ? "Pending review" : undefined}
      title={shop.name}
      meta={shop.location}
      contact={shop.contact}
      enquiry={actions}
    >
      <Specifications groups={[{title:"Business details",items:[
          !!shop.address && ["Address", shop.address],
          shop.delivery != null && [
            "Delivery",
            shop.delivery ? shop.coverage || "Available" : "Unavailable",
          ],
          ...(shop.operatingHours ?? []).map(h=>[h.day,h.hours] as [string,string]),
          ...(shop.hours ?? []).map(
            (h) =>
              [h.day, h.open ? h.opens + " – " + h.closes : "Closed"] as [
                string,
                string,
              ],
          ),
          shop.serviceArea.length > 0 && [
            "Service areas",
            shop.serviceArea.join(", "),
          ],
        ]}]}/>
      <IconFacts items={[{label:"Business",value:shop.name,icon:Store01Icon},{label:"Location",value:shop.location,icon:Location01Icon}]}/>
      <DetailSection title="About this business"><Description text={shop.description}/></DetailSection>
      {shop.website && (
        <a href={shop.website} target="_blank" rel="noopener noreferrer">
          Website or social page
        </a>
      )}
      {shop.services.length > 0 && (
        <section id="shop-services" className="shop-section">
          <h2>Products and services</h2>
          <DetailFacts
            items={shop.services.map(
              (service) =>
                [
                  service.name,
                  [
                    service.description,
                    service.price != null
                      ? "From MK " + service.price.toLocaleString("en-MW")
                      : "",
                  ]
                    .filter(Boolean)
                    .join(" · "),
                ] as [string, string],
            )}
          />
        </section>
      )}
      {liveServices ? (
        <ShopStock slug={shop.slug} kind="spare-parts" />
      ) : (
        <ShopParts hub={hub} />
      )}
      <ShopStock slug={shop.slug} kind="vehicles" />
    </MarketplaceDetail>
    {liveServices && <BusinessCatalogue slug={shop.slug} />}
    </>
  );
}
export function ShopParts({ hub }: { hub: string | undefined }) {
  return (
    <section id="shop-parts" className="shop-section">
      <h2>Spare parts</h2>
      {hub && <a href={`${hub}/parts`}>Browse spare parts on Auto Hub</a>}
    </section>
  );
}
