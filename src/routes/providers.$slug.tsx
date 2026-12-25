import { ListingGallery } from "@grandline/ui/images";
import { sampleProviders } from "../lib/sample-catalogue";
import { SampleNotice } from "../components/sample-notice";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { directory } from "../lib/directory";
import { Availability } from "../components/availability";
import { useEnquiry } from "../components/enquiry";
import { DetailLayout, DetailFacts } from "@grandline/ui";
import { serviceLabel } from "../lib/business-application";
export const Route = createFileRoute("/providers/$slug")({
  head: ({ params }) =>
    params.slug.startsWith("sample-")
      ? { meta: [{ name: "robots", content: "noindex,nofollow" }] }
      : {},
  component: Profile,
});
function Profile() {
  const { slug } = Route.useParams();
  const query = useQuery({
    enabled: directory.supported,
    ...(!directory.supported
      ? {
          initialData: { state: "unavailable" } as Awaited<
            ReturnType<typeof directory.detail>
          >,
        }
      : {}),
    queryKey: ["provider", slug],
    queryFn: ({ signal }) => directory.detail(slug, undefined, signal),
    retry: false,
  });
  const sample =
    import.meta.env.DEV && !directory.supported
      ? sampleProviders.find((entry) => entry.slug === slug)
      : undefined;
  const result = sample
    ? { state: "ready" as const, data: sample }
    : query.data;
  const entry = result?.state === "ready" ? result.data : undefined;
  const enquiry = useEnquiry(sample ? undefined : entry?.id);
  const breadcrumb = (
    <nav className="breadcrumb" aria-label="Breadcrumb">
      <Link to="/">Services</Link>
      <span>/</span>
      <Link to="/providers">Providers</Link>
    </nav>
  );
  if (!entry)
    return (
      <section className="wrap section">
        {breadcrumb}
        <Availability
          result={query.isError ? { state: "error", reason: "network" } : result}
          pending={query.isPending}
          retry={() => {
            void query.refetch();
          }}
        />
      </section>
    );
  const contact = (
    <>
      {entry.contact.phone && (
        <a className="button secondary" href={`tel:${entry.contact.phone}`}>
          Call
        </a>
      )}
      {entry.contact.whatsapp && (
        <a
          className="button secondary"
          href={`https://wa.me/${entry.contact.whatsapp.replace(/\D/g, "")}`}
          target="_blank"
          rel="noopener noreferrer"
        >
          WhatsApp
        </a>
      )}
    </>
  );
  const hasActions =
    enquiry.available || !!entry.contact.phone || !!entry.contact.whatsapp;
  return (
    <div className="wrap">
      {sample && <SampleNotice />}
      <DetailLayout
        breadcrumb={breadcrumb}
        gallery={<ListingGallery images={entry.images} name={entry.name} />}
        status={entry.reviewStatus === "pending" ? "Pending review" : undefined}
        title={entry.name}
        meta={entry.location}
        actions={
          hasActions ? (
            <>
              {enquiry.button}
              {contact}
            </>
          ) : undefined
        }
        mobileAction={
          hasActions ? (
            <>
              {enquiry.button}
              {contact}
            </>
          ) : undefined
        }
      >
        <DetailFacts
          items={[
            ["Services", entry.categories.map(serviceLabel).join(", ")],
            entry.serviceArea.length > 0 && [
              "Service areas",
              entry.serviceArea.join(", "),
            ],
            !!entry.supportedMakes?.length && [
              "Vehicle makes",
              entry.supportedMakes.join(", "),
            ],
            ...(entry.operatingHours ?? []).map(
              (item) => [item.day, item.hours] as [string, string],
            ),
          ]}
        />
        <p>{entry.description}</p>
      </DetailLayout>
      {enquiry.dialog}
    </div>
  );
}
