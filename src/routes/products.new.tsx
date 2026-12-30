import { createFileRoute } from "@tanstack/react-router";
import { CatalogueItemFlow } from "../components/catalogue-item-flow";
export const Route = createFileRoute("/products/new")({
  validateSearch: (input: Record<string, unknown>) => ({
    type:
      input["type"] === "service" ? ("service" as const) : ("product" as const),
    business:
      typeof input["business"] === "string" &&
      /^[0-9a-f-]{36}$/i.test(input["business"])
        ? input["business"]
        : undefined,
    application:
      typeof input["application"] === "string" &&
      /^[0-9a-f-]{36}$/i.test(input["application"])
        ? input["application"]
        : undefined,
  }),
  head: () => ({
    meta: [
      { title: "Add catalogue item | Grandline" },
      { name: "robots", content: "noindex,nofollow" },
    ],
  }),
  component: Page,
});
function Page() {
  return <CatalogueItemFlow type={Route.useSearch().type} />;
}
