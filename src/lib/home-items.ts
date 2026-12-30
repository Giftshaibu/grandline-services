import { queryOptions, type QueryClient } from "@tanstack/react-query";
import { listCatalogue } from "./catalogue";
export const homeItemsOptions = (type: "product" | "service") =>
  queryOptions({
    queryKey: ["homepage", "services", "items", type],
    queryFn: ({ signal }) =>
      listCatalogue(
        { type },
        undefined,
        AbortSignal.any([signal, AbortSignal.timeout(8000)]),
      ),
    staleTime: 60000,
    refetchOnWindowFocus: true,
    retry: false,
  });
export async function loadHomeItems(client: QueryClient) {
  const [products, services] = await Promise.allSettled([
    client.ensureQueryData(homeItemsOptions("product")),
    client.ensureQueryData(homeItemsOptions("service")),
  ]);
  return {
    products: products.status === "fulfilled" ? products.value : null,
    services: services.status === "fulfilled" ? services.value : null,
    updatedAt: Date.now(),
  };
}
export type HomeItemsData = Awaited<ReturnType<typeof loadHomeItems>>;
