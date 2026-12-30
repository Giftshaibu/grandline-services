import { z } from "zod";
export const catalogueItemSchema = z.object({
  category: z.string(),
  brand: z.string(),
  viscosity: z.string(),
  packSize: z.number().positive().nullable(),
  packUnit: z.string(),
  sku: z.string(),
  availability: z.enum(["available", "out-of-stock", "on-request"]),
  price: z.number().int().nonnegative().nullable(),
  unit: z.string(),
});
export type CatalogueItemDraft = {
  category: string;
  brand: string;
  viscosity: string;
  packSize: string;
  packUnit: string;
  sku: string;
  availability: "available" | "out-of-stock" | "on-request";
  price: string;
  unit: string;
};
export function emptyCatalogueItem(): CatalogueItemDraft {
  return {
    category: "",
    brand: "",
    viscosity: "",
    packSize: "",
    packUnit: "",
    sku: "",
    availability: "on-request",
    price: "",
    unit: "item",
  };
}
