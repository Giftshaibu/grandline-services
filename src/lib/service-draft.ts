import { listingLocation, splitLocation } from "@grandline/ui/location";
import { z } from "zod";
import type { BusinessApplication } from "./business-application";
import { catalogueItemSchema } from "./catalogue-types";
const normalized = z.object({
  item: catalogueItemSchema.optional(),
  premises: z.boolean().optional(),
  country: z.string().default("Malawi"),
  address: z.string().default(""),
  whatsapp: z.string().default(""),
  website: z.string().default(""),
  delivery: z.boolean().default(false),
  coverage: z.string().default(""),
  hours: z
    .array(
      z.object({
        day: z.string(),
        open: z.boolean(),
        opens: z.string().default(""),
        closes: z.string().default(""),
      }),
    )
    .nullable()
    .default(null),
  type: z.string(),
  name: z.string(),
  description: z.string(),
  location: z.string(),
  serviceAreas: z.array(z.string()),
  offerings: z.array(
    z.object({
      category: z.string(),
      description: z.string().default(""),
      price: z.number().int().nonnegative().nullable().default(null),
    }),
  ),
  contactName: z.string(),
  phone: z.string(),
  email: z.string().default(""),
  publishPhone: z.boolean(),
});
export function serviceDraft(
  draft: BusinessApplication,
  publishPhone: boolean,
) {
  return normalized.parse({
    ...draft,
    ...(draft.item ? { item: { ...draft.item, price: draft.item.price.trim() ? Number(draft.item.price.replaceAll(",", "")) : null, packSize: draft.item.packSize.trim() ? Number(draft.item.packSize) : null } } : {}),
    location: listingLocation(draft.location, draft.region),
    address: draft.premises ? draft.address : "",
    coverage: draft.delivery ? draft.coverage : "",
    whatsapp: draft.samePhone ? draft.phone : draft.whatsapp,
    serviceAreas: draft.areas
      .split(/[,\n]/)
      .map((area) => area.trim())
      .filter(Boolean),
    offerings: draft.offerings.map(({ category, description, price }) => ({
      category,
      description,
      price: price.trim() ? Number(price.replace(/,/g, "")) : null,
    })),
    publishPhone,
  });
}
export function restoreServiceDraft(input: unknown) {
  const value = normalized.parse(input);
  const draft: BusinessApplication = {
    ...(value.item ? { item: { ...value.item, price: value.item.price === null ? "" : String(value.item.price), packSize: value.item.packSize === null ? "" : String(value.item.packSize) } } : {}),
    type: value.type,
    premises: value.premises ?? value.type === "shop",
    address:
      value.address ||
      (value.premises === undefined && value.type === "shop"
        ? value.location
        : ""),
    country: value.country,
    whatsapp: value.whatsapp,
    samePhone: !!value.whatsapp && value.whatsapp === value.phone,
    website: value.website,
    delivery: value.delivery,
    coverage: value.coverage,
    hours: value.hours,
    name: value.name,
    description: value.description,
    region: splitLocation(value.location).region,
    location: splitLocation(value.location).place,
    areas: value.serviceAreas.join(", "),
    contactName: value.contactName,
    phone: value.phone,
    email: value.email,
    offerings: value.offerings
      .filter((item) => item.category)
      .map((item, index) => ({
        ...item,
        id: `saved-${index}`,
        price: item.price === null ? "" : String(item.price),
      })),
  };
  return { draft, publishPhone: value.publishPhone };
}
