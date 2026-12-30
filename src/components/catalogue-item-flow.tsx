import { Button } from "@grandline/ui";
import { useEffect, useRef, useState, type RefObject } from "react";
import { RegionSelect, splitLocation } from "@grandline/ui/location";
import { ApplicationWizard } from "./application-wizard";
import {
  ApplicationField as Field,
  ReviewSection,
  ReviewFacts,
} from "./application-fields";
import { ApplicationPhotos, useApplicationPhotos } from "./application-photos";
import {
  DraftController,
  DraftBusinessField,
  DraftSavedPhotos,
  useDraft,
} from "./live-application-actions";
import { businessRequest, applicationPage } from "../lib/business-api";
import {
  emptyBusinessApplication,
  type BusinessApplication,
} from "../lib/business-application";
import {
  emptyCatalogueItem,
  type CatalogueItemDraft,
} from "../lib/catalogue-types";
import { catalogueErrors } from "../lib/catalogue-validation";
import { categories } from "../lib/categories";
import { liveServices } from "../lib/config";

const initialDraft = (type: "product" | "service") => ({
  ...emptyBusinessApplication(),
  type,
  item: { ...emptyCatalogueItem(), unit: type === "service" ? "job" : "item" },
});
function BusinessChoice({
  onPrefill,
  onSelected,
  loaded,
}: {
  onPrefill: (payload: Record<string, unknown>) => void;
  onSelected: (id: string) => void;
  loaded: RefObject<string>;
}) {
  const state = useDraft();
  const selected = state.kind === "ready" ? state.businessId : "";
  const [attempt, setAttempt] = useState(0);
  useEffect(() => onSelected(selected), [selected]);
  useEffect(() => {
    if (state.kind !== "ready" || state.application || !state.ready) return;
    const requested = new URLSearchParams(window.location.search).get(
      "business",
    );
    if (
      !selected &&
      requested &&
      state.businesses.some((row) => row.id === requested)
    )
      state.setBusinessId(requested);
    if (!selected || loaded.current === selected) return;
    loaded.current = selected;
    void state.execute(async (token) => {
      let cursor: string | null = null;
      let profile: (typeof applicationPage._type.items)[number] | undefined;
      do {
        const page: typeof applicationPage._type = await businessRequest(
          `/services/applications?businessId=${encodeURIComponent(selected)}&limit=50${cursor ? `&cursor=${encodeURIComponent(cursor)}` : ""}`,
          applicationPage,
          token,
        );
        profile = page.items.find(
          (row) =>
            row.payload["type"] !== "product" &&
            row.payload["type"] !== "service",
        );
        cursor = page.nextCursor;
      } while (!profile && cursor);
      if (!profile)
        throw new Error(
          "Complete this business profile before adding catalogue items.",
        );
      onPrefill(profile.payload);
      state.setPublishPhone(profile.payload["publishPhone"] === true);
    });
  }, [selected, state.kind === "ready" ? state.businesses.length : 0, attempt]);
  return (
    <>
      <DraftBusinessField existingOnly />
      {state.kind === "ready" && state.failed && selected && (
        <Button
          variant="text"
          onClick={() => {
            loaded.current = "";
            setAttempt((value) => value + 1);
          }}
        >
          Retry business details
        </Button>
      )}
    </>
  );
}

export function CatalogueItemFlow({ type }: { type: "product" | "service" }) {
  const loadedBusiness = useRef("");
  const [businessId, setBusinessId] = useState("");
  const [draft, setDraft] = useState<BusinessApplication>(() =>
    initialDraft(type),
  );
  const [epoch, setEpoch] = useState(0),
    photos = useApplicationPhotos();
  const update = (patch: Partial<BusinessApplication>) =>
    setDraft((previous) => ({ ...previous, ...patch }));
  const item = draft.item ?? emptyCatalogueItem();
  const updateItem = (patch: Partial<CatalogueItemDraft>) =>
    setDraft((previous) => ({
      ...previous,
      item: { ...(previous.item ?? emptyCatalogueItem()), ...patch },
      offerings: [
        {
          id: "item",
          category: patch.category ?? previous.item?.category ?? "",
          description: previous.description,
          price: patch.price ?? previous.item?.price ?? "",
        },
      ],
    }));
  const input = (
    key:
      "name" | "description" | "location" | "contactName" | "phone" | "email",
    label: string,
    multiline = false,
  ) => (
    <Field name={key} label={label}>
      {multiline ? (
        <textarea
          rows={4}
          maxLength={2000}
          value={draft[key]}
          onChange={(e) => update({ [key]: e.target.value })}
        />
      ) : (
        <input
          maxLength={key === "email" ? 254 : 120}
          value={draft[key]}
          onChange={(e) => update({ [key]: e.target.value })}
        />
      )}
    </Field>
  );
  const attribute = (
    key: keyof CatalogueItemDraft,
    label: string,
    numeric = false,
  ) => (
    <Field name={key} label={label}>
      <input
        type={numeric ? "number" : "text"}
        min={numeric ? "0" : undefined}
        step={key === "packSize" ? "any" : numeric ? "1" : undefined}
        maxLength={120}
        value={item[key]}
        onChange={(e) => updateItem({ [key]: e.target.value })}
      />
    </Field>
  );
  const photoFields = (
    <>
      <DraftSavedPhotos />
      <ApplicationPhotos
        label="Item photos (optional)"
        files={photos.files}
        previews={photos.previews}
        onChange={photos.setFiles}
      />
    </>
  );
  return (
    <DraftController
      key={epoch}
      enabled={liveServices}
      draft={draft}
      files={photos.files}
      onRestore={(value) => {
        setDraft(value);
        photos.setFiles([]);
      }}
    >
      <ApplicationWizard
        title={draft.type === "service" ? "Add a service" : "Add a product"}
        steps={[
          "Item details",
          "Price & specifications",
          "Photos & location",
          "Review",
        ]}
        live={liveServices}
        fees={
          <p className="field-hint">
            Catalogue items use the business’s existing billing arrangement. No
            payment is taken here.
          </p>
        }
        validateStep={(step) => ({
          ...catalogueErrors(draft, step),
          ...(step === 0 && !businessId
            ? { businessId: "Choose an existing business." }
            : {}),
        })}
        onReset={() => {
          loadedBusiness.current = "";
          setDraft(initialDraft(type));
          photos.setFiles([]);
          setEpoch((value) => value + 1);
        }}
        renderStep={(step) => (
          <>
            {step === 0 && (
              <>
                <BusinessChoice
                  loaded={loadedBusiness}
                  onSelected={setBusinessId}
                  onPrefill={(payload) => {
                    const location = splitLocation(
                      String(payload["location"] ?? ""),
                    );
                    update({
                      location: location.place,
                      region: location.region,
                      contactName: String(payload["contactName"] ?? ""),
                      phone: String(payload["phone"] ?? ""),
                      email: String(payload["email"] ?? ""),
                      whatsapp: String(payload["whatsapp"] ?? ""),
                      areas: Array.isArray(payload["serviceAreas"])
                        ? payload["serviceAreas"].join(", ")
                        : "",
                    });
                  }}
                />
                <div className="application-form-grid">
                  {input(
                    "name",
                    draft.type === "service"
                      ? "Service title"
                      : "Product title",
                  )}
                  <Field name="category" label="Category">
                    <select
                      value={item.category}
                      onChange={(e) => updateItem({ category: e.target.value })}
                    >
                      <option value="">Choose category</option>
                      {categories
                        .filter((row) => row[3] === draft.type)
                        .map(([key, label]) => (
                          <option value={key} key={key}>
                            {label}
                          </option>
                        ))}
                    </select>
                  </Field>
                </div>
                {input("description", "Description", true)}
              </>
            )}
            {step === 1 && (
              <div className="application-form-grid">
                {attribute("price", "Price (MWK, optional)", true)}
                <Field name="unit" label="Price per">
                  <select
                    value={item.unit}
                    onChange={(e) => updateItem({ unit: e.target.value })}
                  >
                    {(draft.type === "service"
                      ? ["job", "hour", "day", "visit"]
                      : ["item", "pack", "pair", "set"]
                    ).map((unit) => (
                      <option key={unit}>{unit}</option>
                    ))}
                  </select>
                </Field>
                {draft.type === "product" && (
                  <>
                    {attribute("brand", "Brand (optional)")}
                    {attribute("sku", "SKU / part number (optional)")}
                    {item.category === "oils-lubricants" &&
                      attribute("viscosity", "Oil grade (optional)")}
                    {attribute("packSize", "Pack size (optional)", true)}
                    <Field name="packUnit" label="Pack unit">
                      <select
                        value={item.packUnit}
                        onChange={(e) =>
                          updateItem({ packUnit: e.target.value })
                        }
                      >
                        <option value="">Choose unit</option>
                        {["l", "ml", "kg", "g", "item", "pair", "set"].map(
                          (unit) => (
                            <option key={unit}>{unit}</option>
                          ),
                        )}
                      </select>
                    </Field>
                  </>
                )}
                <Field name="availability" label="Availability">
                  <select
                    value={item.availability}
                    onChange={(e) =>
                      updateItem({
                        availability: e.target
                          .value as CatalogueItemDraft["availability"],
                      })
                    }
                  >
                    <option value="on-request">On request</option>
                    <option value="available">Available</option>
                    <option value="out-of-stock">Out of stock</option>
                  </select>
                </Field>
              </div>
            )}
            {step === 2 && (
              <>
                {photoFields}
                <div className="application-form-grid">
                  <RegionSelect
                    value={draft.region}
                    place={draft.location}
                    onChange={(region) => update({ region })}
                  />
                  {input("location", "Location")}
                </div>
                <p className="text-sm text-muted-foreground">Contact buttons use your business profile. <a href="/my-businesses">Manage business contact details</a>.</p>
              </>
            )}
          </>
        )}
        renderReview={(edit) => (
          <>
            <ReviewSection title="Item" step={0} edit={edit}>
              <ReviewFacts
                items={[
                  ["Title", draft.name],
                  [
                    "Category",
                    categories.find((row) => row[0] === item.category)?.[1] ??
                      item.category,
                  ],
                ]}
              />
              <p>{draft.description}</p>
            </ReviewSection>
            <ReviewSection title="Price & specifications" step={1} edit={edit}>
              <ReviewFacts
                items={[
                  [
                    "Price",
                    item.price
                      ? `MWK ${Number(item.price).toLocaleString("en-MW")} / ${item.unit}`
                      : "Price on enquiry",
                  ],
                  ["Brand", item.brand],
                  ["Oil grade", item.viscosity],
                  [
                    "Pack",
                    item.packSize ? `${item.packSize} ${item.packUnit}` : "",
                  ],
                  ["Availability", item.availability],
                ]}
              />
            </ReviewSection>
            <ReviewSection title="Photos & location" step={2} edit={edit}>
              {photoFields}
              <ReviewFacts
                items={[
                  ["Location", draft.location],
                ]}
              />
            </ReviewSection>
          </>
        )}
      />
    </DraftController>
  );
}
