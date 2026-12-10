import { useQuery } from "@tanstack/react-query";
import {
  homeShopsOptions,
  homeProvidersOptions,
  type HomeCatalogueData,
} from "../lib/home-catalogue";
import { HomeCatalogueSection } from "./home-catalogue-section";
import { ShopCard } from "./shop-card";
import { ProviderCard } from "./provider-card";
export function HomeCatalogue({ initial }: { initial?: HomeCatalogueData }) {
  const shops = useQuery({
    ...homeShopsOptions(),
    ...(initial
      ? { initialData: initial.shops, initialDataUpdatedAt: initial.updatedAt }
      : {}),
  });
  const providers = useQuery({
    ...homeProvidersOptions(),
    ...(initial
      ? {
          initialData: initial.providers,
          initialDataUpdatedAt: initial.updatedAt,
        }
      : {}),
  });
  const shopItems =
    shops.data?.state === "ready" ? shops.data.data.items.slice(0, 6) : [];
  const providerItems =
    providers.data?.state === "ready"
      ? providers.data.data.items.slice(0, 6)
      : [];
  return (
    <>
      <HomeCatalogueSection
        title="Automotive shops"
        href="/shops"
        listHref="/list-your-business"
        result={shops.data}
        pending={shops.isPending}
        failed={shops.isError}
        fetching={shops.isFetching}
        retry={() => void shops.refetch()}
        empty={!shopItems.length}
      >
        {shopItems.map((shop) => (
          <ShopCard key={shop.id} shop={shop} />
        ))}
      </HomeCatalogueSection>
      <HomeCatalogueSection
        title="Service providers"
        href="/providers"
        listHref="/list-your-business"
        result={providers.data}
        pending={providers.isPending}
        failed={providers.isError}
        fetching={providers.isFetching}
        retry={() => void providers.refetch()}
        empty={!providerItems.length}
      >
        {providerItems.map((entry) => (
          <ProviderCard key={entry.id} entry={entry} />
        ))}
      </HomeCatalogueSection>
    </>
  );
}
