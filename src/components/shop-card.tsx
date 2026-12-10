import type { Shop } from "../lib/contracts";
export function ShopCard({ shop }: { shop: Shop }) {
  return (
    <article className="entry-card">
      <div className="card-body">
        {shop.reviewStatus === "pending" && (
          <p>
            <strong>Pending review</strong>
          </p>
        )}
        <h3>
          <a href={"/shops/" + encodeURIComponent(shop.slug)}>{shop.name}</a>
        </h3>
        <p>{shop.location}</p>
        <p>{shop.description}</p>
      </div>
    </article>
  );
}
