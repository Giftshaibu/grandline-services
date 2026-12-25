import { HomeCatalogue } from "../components/home-catalogue";
import { SectionHeading } from "@grandline/ui";
import { loadHomeCatalogue } from "../lib/home-catalogue";
import { EcosystemDiscovery } from "../components/ecosystem-navigation";
import { ListingCallout } from "../components/listing-callout";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { MarketplaceHero } from "../components/marketplace-hero";
import { Search } from "../components/search";
import { categories } from "../lib/categories";
export const Route = createFileRoute("/")({
  loader: ({ context }) => loadHomeCatalogue(context.queryClient),
  component: Home,
});
function Home() {
  const initial = Route.useLoaderData();
  const navigate = useNavigate();
  return (
    <>
      <MarketplaceHero
        slot="home-hero"
        title="Your vehicle. The right people."
        description="Explore automotive shops, specialist services and spare parts across Malawi."
      >
        <a className="button" href="/shops">
          Browse shops →
        </a>
      </MarketplaceHero>
      <section className="wrap section">
        <h2>What does your vehicle need?</h2>
        <Search
          onSearch={(search) => {
            void navigate({ to: "/providers", search });
          }}
        />
        <SectionHeading title="Explore automotive expertise" action={
          <Link to="/providers">All services →</Link>
        } />
        <div className="category-list">
          {categories.map(([slug, name]) => (
            <Link
              key={slug}
              className="category-link"
              to="/providers"
              search={{ category: slug }}
            >
              {name}
            </Link>
          ))}
        </div>
      </section>
      <HomeCatalogue initial={initial} />
      <EcosystemDiscovery />
      <div className="wrap">
        <ListingCallout />
      </div>
    </>
  );
}
