import { categories } from "./categories";
export const marketplaceLinks = [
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
export const searchDestination = "/providers";

export function categoryLinks(href: string): { href: string; label: string }[] {
  return categories.map(([slug, label]) => ({
    href: `${href}?category=${encodeURIComponent(slug)}`,
    label,
  }));
}

export const listingAction = {
  href: "/list-your-business",
  label: "List your business",
} as const;
