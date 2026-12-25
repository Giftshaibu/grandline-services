import { ListingGallery } from "@grandline/ui/images";
import { DetailFacts, DetailLayout } from "@grandline/ui";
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
    <DetailLayout
      gallery={<ListingGallery images={shop.images} name={shop.name} />}
      status={shop.reviewStatus === "pending" ? "Pending review" : undefined}
      title={shop.name}
      meta={shop.location}
      actions={actions}
      mobileAction={actions}
    >
      <DetailFacts
        items={[
          shop.serviceArea.length > 0 && [
            "Service areas",
            shop.serviceArea.join(", "),
          ],
        ]}
      />
      <p>{shop.description}</p>
      {shop.services.length > 0 && (
        <section id="shop-services" className="shop-section">
          <h2>Services</h2>
          <DetailFacts
            items={shop.services.map(
              (service) =>
                [service.name, service.description ?? ""] as [string, string],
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
    </DetailLayout>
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
