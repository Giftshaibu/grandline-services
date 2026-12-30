import { z } from "zod";
import { apiBaseUrl, liveServices } from "./config";
import { providerSchema, searchSchema } from "./contracts";
import { catalogueItemSchema } from "./catalogue-types";
export const catalogueEntrySchema = providerSchema.extend({
  type: z.enum(["product", "service"]),
  item: catalogueItemSchema,
  businessId: z.string().uuid(),
  businessSlug: z.string(),
  businessName: z.string(),
});
export type CatalogueEntry = z.infer<typeof catalogueEntrySchema>;
export const cataloguePageSchema = z.object({
  items: z.array(catalogueEntrySchema),
  nextCursor: z.string().nullable(),
});
export const catalogueSearchSchema = searchSchema.extend({
  type: z.enum(["product", "service"]).optional().catch(undefined),
  business: z.string().max(120).optional(),
  brand: z.string().max(120).optional(),
  viscosity: z.string().max(20).optional(),
  packSize: z.string().max(20).optional(),
  packUnit: z.string().max(20).optional(),
  minPrice: z.string().max(16).optional(),
  maxPrice: z.string().max(16).optional(),
});
export type CatalogueSearch = z.infer<typeof catalogueSearchSchema>;
export const catalogueSearch = (value: unknown) =>
  catalogueSearchSchema.parse(value);
export async function publicCatalogueRequest<T>(
  path: string,
  schema: z.ZodType<T, z.ZodTypeDef, unknown>,
  signal?: AbortSignal,
) {
  if (!liveServices || !apiBaseUrl)
    throw new Error("Catalogue is temporarily unavailable.");
  const response = await fetch(`${apiBaseUrl}/api/v1${path}`, {
    cache: "no-store",
    ...(signal ? { signal } : {}),
  });
  if (!response.ok)
    throw new Error(
      response.status === 404
        ? "This listing is no longer available."
        : "Catalogue could not load. Please retry.",
    );
  return schema.parse(await response.json());
}
export function listCatalogue(
  search: CatalogueSearch,
  cursor?: string,
  signal?: AbortSignal,
) {
  const params = new URLSearchParams(
    Object.entries(search).filter(([, value]) => !!value) as [string, string][],
  );
  if (cursor) params.set("cursor", cursor);
  return publicCatalogueRequest(
    `/services/catalogue?${params}`,
    cataloguePageSchema,
    signal,
  );
}
export const catalogueDetail = (slug: string, signal?: AbortSignal) =>
  publicCatalogueRequest(
    `/services/catalogue/${encodeURIComponent(slug)}`,
    catalogueEntrySchema,
    signal,
  );
export const cataloguePrice = (entry: CatalogueEntry) =>
  entry.item.price === null
    ? "Price on enquiry"
    : `MWK ${entry.item.price.toLocaleString("en-MW")} / ${entry.item.unit}`;
export const availabilityLabel = {
  available: "Available",
  "out-of-stock": "Out of stock",
  "on-request": "On request",
};
