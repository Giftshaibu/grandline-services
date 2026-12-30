import type { BusinessApplication } from "./business-application";
import { catalogueItemSchema } from "./catalogue-types";
import { categories } from "./categories";
export function catalogueErrors(d: BusinessApplication, step: number) {
  const errors: Record<string, string> = {};
  if (step === 0) {
    if (!d.name.trim()) errors["name"] = "Enter a product or service title.";
    if (d.description.trim().length < 10)
      errors["description"] = "Add at least ten characters.";
    if (
      !categories.some(
        ([key, , , type]) => key === d.item?.category && type === d.type,
      )
    )
      errors["category"] = "Choose a category.";
  }
  if (step === 1) {
    const parsed = catalogueItemSchema.safeParse({
      ...d.item,
      price: d.item?.price.trim()
        ? Number(d.item.price.replaceAll(",", ""))
        : null,
      packSize: d.item?.packSize.trim() ? Number(d.item.packSize) : null,
    });
    if (!parsed.success)
      for (const issue of parsed.error.issues)
        errors[String(issue.path[0])] = issue.message;
    if (
      d.item?.viscosity &&
      !/^\d{1,2}\s*W\s*-?\s*\d{1,2}$/i.test(d.item.viscosity)
    )
      errors["viscosity"] = "Use an oil grade such as 5W-30.";
    if (!!d.item?.packSize !== !!d.item?.packUnit)
      errors["packSize"] = "Enter both pack size and unit.";
  }
  if (step === 2) {
    if (!d.location.trim()) errors["location"] = "Enter the item location.";

  }
  return errors;
}
