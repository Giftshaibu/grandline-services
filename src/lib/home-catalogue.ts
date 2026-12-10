import { queryOptions, type QueryClient } from "@tanstack/react-query";
import { directory } from "./directory";
import { shops } from "./shops";
const options = {
  staleTime: 60000,
  retry: false,
  refetchOnWindowFocus: true,
  refetchOnMount: true,
} as const;
export const homeShopsOptions = () =>
  queryOptions({
    ...options,
    queryKey: ["homepage", "services", "shops"],
    queryFn: ({ signal }) =>
      shops.list(
        {},
        undefined,
        AbortSignal.any([signal, AbortSignal.timeout(8000)]),
      ),
  });
export const homeProvidersOptions = () =>
  queryOptions({
    ...options,
    queryKey: ["homepage", "services", "providers"],
    queryFn: ({ signal }) =>
      directory.list(
        {},
        undefined,
        AbortSignal.any([signal, AbortSignal.timeout(8000)]),
      ),
  });

export async function loadHomeCatalogue(client: QueryClient) {
  const [shops, providers] = await Promise.allSettled([
    client.ensureQueryData(homeShopsOptions()),
    client.ensureQueryData(homeProvidersOptions()),
  ]);
  const failed = { state: "error", reason: "network" } as const;
  return {
    shops: shops.status === "fulfilled" ? shops.value : failed,
    providers: providers.status === "fulfilled" ? providers.value : failed,
    updatedAt: Date.now(),
  };
}
export type HomeCatalogueData = Awaited<ReturnType<typeof loadHomeCatalogue>>;
