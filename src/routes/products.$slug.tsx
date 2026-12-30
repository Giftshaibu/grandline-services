import { catalogueDetail } from "../lib/catalogue";
import { createFileRoute } from "@tanstack/react-router";
import { ProductDetail } from "../components/product-detail";
export const Route = createFileRoute("/products/$slug")({
  loader: ({ context, params }) =>
    context.queryClient
      .ensureQueryData({
        queryKey: ["catalogue-item", params.slug],
        queryFn: ({ signal }) =>
          catalogueDetail(
            params.slug,
            AbortSignal.any([signal, AbortSignal.timeout(8000)]),
          ),
        staleTime: 60000,
        retry: false,
      })
      .catch(() => null),
  head: ({ loaderData }) => ({
    meta: [
      { title: `${loaderData?.name ?? "Product or service"} | Grandline` },
    ],
  }),
  component: Page,
});
function Page() {
  return (
    <ProductDetail
      slug={Route.useParams().slug}
      initial={Route.useLoaderData()}
    />
  );
}
