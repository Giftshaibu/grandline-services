import { CategoryCards } from "../components/category-cards";
import { HomeItems } from "../components/home-items";
import { loadHomeItems } from "../lib/home-items";
import { HomeCatalogue } from "../components/home-catalogue";
import { SectionHeading } from "@grandline/ui";
import { loadHomeCatalogue } from "../lib/home-catalogue";
import { EcosystemDiscovery } from "../components/ecosystem-navigation";
import { ListingCallout } from "../components/listing-callout";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { MarketplaceHero } from "../components/marketplace-hero";
import { Search } from "../components/search";
import { categories, groups } from "../lib/categories";
export const Route = createFileRoute("/")({
  loader: async ({ context }) => {
    const [catalogue, items] = await Promise.all([
      loadHomeCatalogue(context.queryClient),
      loadHomeItems(context.queryClient),
    ]);
    return { catalogue, items };
  },
  component: Home,
});
function Home() {
  const initial = Route.useLoaderData();
  const navigate = useNavigate();
  return (
    <>
      <MarketplaceHero
        slot="home-hero"
        title="Auto Services &amp; Suppliers"
        description="Explore automotive shops, specialist services and spare parts across Malawi."
      >
        <a className="button" href="/shops">
          Browse shops →
        </a>
      </MarketplaceHero>
      <section className="wrap section">
        <h2>What does your vehicle need?</h2>
        <Search
          label="Find businesses"
          onSearch={(search) => {
            void navigate({ to: "/businesses", search });
          }}
        />
        <SectionHeading
          title="Browse by category"
          action={<Link to="/providers">All providers →</Link>}
        />
        {groups.map(([group, title]) => (
          <section key={group}>
            <h3>{title}</h3>
            <CategoryCards
              items={categories
                .filter((row) => row[3] === group)
                .map(([slug, label]) => ({
                  slug,
                  label,
                  href: `/businesses?category=${slug}`,
                }))}
            />
          </section>
        ))}
      </section>
      <HomeItems initial={initial.items} />
      <HomeCatalogue initial={initial.catalogue} />
      <EcosystemDiscovery />
      <div className="wrap">
        <ListingCallout />
      </div>
    </>
  );
}
