import { categories } from "./categories";
export const marketplaceLinks = [
  {href:"/businesses",label:"Businesses",description:"Browse a business and its catalogue"},
  { href: "/products", label: "Products & services", description: "Browse individual products and services" },
  {
    href: "/shops",
    label: "Shops",
    description: "Browse automotive businesses",
  },
  {
    href: "/providers",
    label: "Providers",
    description: "Find services and products by category",
  },
] as const;
export const productName: string = "Auto Services & Suppliers";
export const searchDestination = "/products";

export function categoryLinks(_href: string) {
  return categories.map(([slug, label, , kind]) => ({
    group: kind === "product" ? "Products & supplies"
      : ["tyres", "batteries", "car-wash", "chauffeur", "mobile-mechanics"].includes(slug)
        ? "Care & transport" : "Workshop services",
    href: `/products?type=${kind}&category=${encodeURIComponent(slug)}`,
    label,
  }));
}

export const listingAction = {
  href: "/list-your-business",
  label: "Get listed",
} as const;
