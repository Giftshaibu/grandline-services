import { sampleShops } from "../lib/sample-catalogue";
import { SampleNotice } from "../components/sample-notice";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { shops } from "../lib/shops";
import { ShopProfile } from "../components/shop-profile";
import { Availability } from "../components/availability";
import { useEnquiry } from "../components/enquiry";
export const Route = createFileRoute("/shops/$slug")({
  head: ({ params }) =>
    params.slug.startsWith("sample-")
      ? { meta: [{ name: "robots", content: "noindex,nofollow" }] }
      : {},
  component: ShopDetail,
});
function ShopDetail() {
  const { slug } = Route.useParams();
  const query = useQuery({
    queryKey: ["shop", slug],
    queryFn: () => shops.detail(slug),
    enabled: shops.supported,
    ...(!shops.supported
      ? {
          initialData: { state: "unavailable" } as Awaited<
            ReturnType<typeof shops.detail>
          >,
        }
      : {}),
    retry: false,
  });
  const sample = import.meta.env.DEV && !shops.supported
    ? sampleShops.find((shop) => shop.slug === slug)
    : undefined;
  const shop = sample ?? (query.data?.state === "ready" ? query.data.data : undefined);
  const enquiry = useEnquiry(sample ? undefined : shop?.id);
  const contact = shop && (
    <>
      {enquiry.button}
      {shop.contact.phone && (
        <a className="button secondary" href={`tel:${shop.contact.phone}`}>
          Call
        </a>
      )}
      {shop.contact.whatsapp && (
        <a
          className="button secondary"
          href={`https://wa.me/${shop.contact.whatsapp.replace(/\D/g, "")}`}
          target="_blank"
          rel="noopener noreferrer"
        >
          WhatsApp
        </a>
      )}
    </>
  );
  const hasActions =
    !!shop &&
    (enquiry.available || !!shop.contact.phone || !!shop.contact.whatsapp);
  return (
    <div className="wrap">
      {sample && <SampleNotice />}
      <nav className="breadcrumb" aria-label="Breadcrumb">
        <a href="/">Auto Services &amp; Suppliers</a>
        <span>/</span>
        <a href="/shops">Shops</a>
      </nav>
      {shop ? (
        <ShopProfile shop={shop} actions={hasActions ? contact : undefined} />
      ) : (
        <Availability
          result={
            query.isError ? { state: "error", reason: "network" } : query.data
          }
          pending={query.isPending}
        />
      )}
      {enquiry.dialog}
    </div>
  );
}
