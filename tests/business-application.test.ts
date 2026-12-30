import {categoryLinks} from "../src/lib/marketplace";
import { restoreServiceDraft, serviceDraft } from "../src/lib/service-draft";
import { it, expect } from "vitest";
import {
  emptyBusinessApplication,
  businessErrors,
  businessFeeRows,
} from "../src/lib/business-application";
it("validates required business, service and contact fields", () => {
  const draft = emptyBusinessApplication();
  expect(businessErrors(draft, 0)).toMatchObject({
    name: expect.any(String),
    areas: expect.any(String),
    phone: expect.any(String),
  });
  expect(businessErrors(draft, 0)).not.toHaveProperty("email");
  expect(businessErrors(draft, 1)).toMatchObject({
    type: expect.any(String),
    offerings: expect.any(String),
  });
});
it("rejects fractional/negative/unsafe advertised prices but accepts omission and whole MWK", () => {
  const draft = emptyBusinessApplication();
  draft.type = "garage";
  draft.offerings = [
    { id: "1", category: "mechanics", description: "", price: "" },
  ];
  draft.offerings[0]!.description = "Engine service and repairs";
  for (const value of ["-1", "1.5", "9007199254740992"]) {
    draft.offerings[0]!.price = value;
    expect(businessErrors(draft, 1)["price0"]).toBeTruthy();
  }
  for (const value of ["", "0", "25000"]) {
    draft.offerings[0]!.price = value;
    expect(businessErrors(draft, 1)).toEqual({});
  }
});
it("shows informational rates without adding or duplicating them", () => {
  const draft = emptyBusinessApplication();
  draft.type = "shop";
  draft.offerings = [
    { id: "1", category: "mechanics", description: "", price: "" },
    { id: "2", category: "mechanics", description: "", price: "" },
    { id: "3", category: "tyres", description: "", price: "" },
  ];
  expect(businessFeeRows(draft).map((row) => row.amount)).toEqual([
    50000, 20000, 50000,
  ]);
});

it.each([
  ["shop", "spare-parts"],
  ["garage", "garages"],
  ["individual", "chauffeur"],
  ["online", "oils-lubricants"],
])("round trips %s without hours or email", (type, category) => {
  const d = {
    ...emptyBusinessApplication(),
    type,
    category,
    name: "Workshop",
    location: "Lilongwe",
    areas: "Central",
    phone: "+265991234567",
    contactName: "Owner",
    description: "Business description",
    offerings: [{ id: "1", category, price: "", description: "" }],
  };
  expect(businessErrors(d, 0)).toEqual({});
  expect(businessErrors(d, 1)).toEqual({});
  const { draft } = restoreServiceDraft(serviceDraft(d, false));
  expect(draft.hours).toBeNull();
  expect(draft.offerings[0]?.category).toBe(category);
});
it("round trips a location without a street address", () => {
  const source = { ...emptyBusinessApplication(), type: "shop", premises: true, region: "Central", location: "Area 25" };
  const saved = serviceDraft(source, false);
  expect(saved.location).toBe("Area 25, Central Region");
  expect(restoreServiceDraft(saved).draft).toMatchObject({ location: "Area 25", region: "Central", address: "" });
});
it("restores legacy shop drafts with location and no invented hours", () => {
  const saved = {
    type: "shop",
    name: "Shop",
    description: "Parts shop",
    location: "Lilongwe",
    phone: "1234567",
    contactName: "Owner",
    publishPhone: false,
    serviceAreas: [],
    offerings: [
      { category: "mechanics", price: 0, description: "Service note" },
    ],
  };
  const { draft } = restoreServiceDraft(saved);
  expect(draft).toMatchObject({
    premises: true,
    address: "Lilongwe",
    hours: null,
    country: "Malawi",
  });
  expect(draft.offerings[0]?.price).toBe("0");
});

it("lists each category once in three navigation groups", () => {
  const links = categoryLinks("/providers");
  expect(links).toHaveLength(18);
  expect(new Set(links.map(l=>l.group)).size).toBe(3);
  expect(links.filter(l=>l.label==="Car wash")).toHaveLength(1);
  expect(links.some(l=>/detailing|roadside/.test(l.href))).toBe(false);
});
