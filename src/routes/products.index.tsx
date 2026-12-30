import { createFileRoute } from "@tanstack/react-router";
import { CatalogueBrowser } from "../components/catalogue-browser";
import { catalogueSearch, listCatalogue } from "../lib/catalogue";
export const Route = createFileRoute("/products/")({
  validateSearch: catalogueSearch,
  loaderDeps: ({ search }) => search,
  loader: ({ context, deps }) =>
    context.queryClient
      .ensureQueryData({
        queryKey: ["catalogue-first-page", deps],
        queryFn: ({ signal }) =>
          listCatalogue(
            deps,
            undefined,
            AbortSignal.any([signal, AbortSignal.timeout(8000)]),
          ),
        staleTime: 60000,
        retry: false,
      })
      .catch(() => null),
  head: () => ({ meta: [{ title: "Products & services | Grandline" }] }),
  component: Products,
});
function Products() {
  const navigate = Route.useNavigate();
  return (
    <CatalogueBrowser
      search={Route.useSearch()}
      initial={Route.useLoaderData()}
      onSearch={(search) => {
        void navigate({ search });
      }}
    />
  );
}
