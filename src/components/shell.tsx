import { MarketplaceShell } from "@grandline/ui";
import { clerkKey, ecosystem, liveServices } from "../lib/config";
import {
  listingAction,
  categoryLinks,
  marketplaceLinks,
  productName,
  searchDestination,
} from "../lib/marketplace";
import { AccountControl, ProductWelcome } from "./auth";

export function Shell({ children }: { children: React.ReactNode }) {
  return (
    <>
      <ProductWelcome />
      <MarketplaceShell
        product={productName}
        sites={ecosystem}
        links={marketplaceLinks}
        categories={categoryLinks}
        listing={listingAction}
        account={<AccountControl header />}
        menuAccount={clerkKey ? <AccountControl /> : null}
        ownerLink={
          liveServices
            ? { href: "/my-businesses", label: "My businesses" }
            : undefined
        }

        searchDestination={searchDestination}
        placeholder="Shop, product or service"
        heading="Find a shop, supplier or specialist."
        intro="Compare local shops, products and automotive services."
        description="Automotive shops, suppliers and service providers across Malawi."
      >
        {children}
      </MarketplaceShell>
    </>
  );
}
