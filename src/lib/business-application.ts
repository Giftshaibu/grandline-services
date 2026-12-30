import { listingLocation } from "@grandline/ui/location";
import { categories } from "./categories";
import type { CatalogueItemDraft } from "./catalogue-types";
import { contactErrors, required, wholeNumber } from "./application-validation";
export type ServiceOffering = {
  id: string;
  category: string;
  description: string;
  price: string;
};
export const types = [
  ["shop", "Physical Automotive Shop", "A parts shop with a storefront"],
  ["online", "Online Seller", "Sell oil or accessories through WhatsApp"],
  ["distributor", "Distributor / Wholesaler", "Supply retailers in bulk"],
  ["supplier", "Independent Supplier", "Source parts on request"],
  ["mobile", "Mobile Service Provider", "Visit customers for repairs"],
  [
    "individual",
    "Individual Service Provider",
    "Work independently as a chauffeur",
  ],
  [
    "garage",
    "Automotive Service Business / Garage",
    "Run a workshop or service centre",
  ],
] as const;
export const days = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
];
export type Hours = {
  day: string;
  open: boolean;
  opens: string;
  closes: string;
}[];
export type BusinessApplication = {
  item?: CatalogueItemDraft;
  premises: boolean;
  country: string;
  address: string;
  whatsapp: string;
  samePhone: boolean;
  website: string;
  delivery: boolean;
  coverage: string;
  hours: Hours | null;
  type: string;
  name: string;
  description: string;
  region: string;
  location: string;
  areas: string;
  contactName: string;
  phone: string;
  email: string;
  offerings: ServiceOffering[];
};
export function emptyBusinessApplication(): BusinessApplication {
  return {
    premises: false,
    country: "Malawi",
    address: "",
    whatsapp: "",
    samePhone: false,
    website: "",
    delivery: false,
    coverage: "",
    hours: null,
    type: "",
    name: "",
    description: "",
    region: "",
    location: "",
    areas: "",
    contactName: "",
    phone: "",
    email: "",
    offerings: [],
  };
}
export const businessSteps = [
  "Business information",
  "Type & categories",
  "Photos & submit",
];
export function businessErrors(d: BusinessApplication, step: number) {
  const errors: Record<string, string> = {};
  if (step === 0) {
    Object.assign(errors, contactErrors(d));
    if (!d.email.trim()) delete errors["email"];
    for (const k of ["name", "description", "location"] as const) {
      const error = required(
        d[k],
        {
          name: "Business name",
          description: "Description",
          location: "City or district",
        }[k],
        k === "description" ? 10 : 1,
      );
      if (error) errors[k] = error;
    }
    if (!d.premises && !d.areas.replace(/[,\s]/g, ""))
      errors["areas"] = "Enter your operating area.";
    if (listingLocation(d.location, d.region).length > 120) errors["location"] = "Shorten the location to fit the selected region.";
    const areas = d.areas
      .split(/[,\n]/)
      .map((a) => a.trim())
      .filter(Boolean);
    if (areas.length > 20 || areas.some((a) => a.length > 120))
      errors["areas"] = "Enter up to 20 areas of up to 120 characters each.";
    if (
      !d.samePhone &&
      d.whatsapp.trim() &&
      contactErrors({ ...d, phone: d.whatsapp })["phone"]
    )
      errors["whatsapp"] = "Enter a valid WhatsApp number.";
    if (
      d.website.trim() &&
      (!/^https?:\/\//i.test(d.website.trim()) ||
        !URL.canParse(d.website.trim()))
    )
      errors["website"] =
        "Enter a full link starting with https:// or http://.";
    for (const h of d.hours ?? [])
      if (h.open && (!h.opens || !h.closes || h.opens >= h.closes))
        errors[h.day] = "Enter both times, with closing after opening.";
  }
  if (step === 1) {
    if (!types.some(([key]) => key === d.type))
      errors["type"] = "Choose one business type.";
    if (
      d.premises &&
      ["online", "individual", "mobile"].includes(d.type) &&
      !d.areas.replace(/[,\s]/g, "")
    )
      errors["areas"] = "Enter your operating area.";
    if (
      !d.offerings.length ||
      d.offerings.some((o) => !categories.some(([key]) => key === o.category))
    )
      errors["offerings"] = "Choose at least one category.";
    d.offerings.forEach((o, i) => {
      const error = wholeNumber(o.price, "Starting price");
      if (error) errors["price" + i] = error;
    });
  }
  return errors;
}
export function businessFeeRows(draft: BusinessApplication) {
  const rows =
    draft.type === "shop" ? [{ label: "Auto shops", amount: 50000 }] : [];
  for (const category of new Set(
    draft.offerings.map((service) => service.category),
  )) {
    const row = categories.find(([slug]) => slug === category);
    if (row) rows.push({ label: row[1], amount: row[2] });
  }
  return rows;
}
export function serviceLabel(category: string) {
  return categories.find(([slug]) => slug === category)?.[1] ?? category;
}
