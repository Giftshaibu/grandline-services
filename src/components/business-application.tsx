import { listingLocation } from "@grandline/ui/location";
import {
  DraftBusinessField,
  DraftController,
  DraftPhoneConsent,
  DraftSavedPhotos,
} from "./live-application-actions";
import { liveServices } from "../lib/config";
import { useState } from "react";
import { ApplicationWizard } from "./application-wizard";
import { ApplicationPhotos, useApplicationPhotos } from "./application-photos";
import {
  ReviewSection,
  ReviewFacts,
  ListingFeeGuide,
} from "./application-fields";
import { BusinessApplicationFields } from "./business-application-fields";
import {
  businessSteps,
  businessErrors,
  businessFeeRows,
  emptyBusinessApplication,
  serviceLabel,
  type BusinessApplication,
  types,
} from "../lib/business-application";
import { optionalPrice } from "../lib/application-validation";
export function BusinessApplicationFlow() {
  const [draft, setDraft] = useState(emptyBusinessApplication);
  const photos = useApplicationPhotos();
  const [resetKey, setResetKey] = useState(0);
  const photosField = (
    <>
      <DraftSavedPhotos />
      <ApplicationPhotos
        files={photos.files}
        previews={photos.previews}
        onChange={photos.setFiles}
      />
    </>
  );
  return (
    <DraftController
      key={resetKey}
      enabled={liveServices}
      draft={draft}
      files={photos.files}
      onRestore={(value) => {
        setDraft(value);
        photos.setFiles([]);
      }}
    >
      <ApplicationWizard
        title="Get listed"
        steps={businessSteps}
        validateStep={(step) => businessErrors(draft, step)}
        onReset={() => {
          setDraft(emptyBusinessApplication());
          photos.setFiles([]);

          setResetKey((value) => value + 1);
        }}
        live={liveServices}
        fees={<ListingFeeGuide rows={businessFeeRows(draft)} />}
        renderStep={(step) => (
          <>
            {step === 0 && <DraftBusinessField />}
            <BusinessApplicationFields
              step={step}
              draft={draft}
              update={(patch: Partial<BusinessApplication>) =>
                setDraft((previous) => ({ ...previous, ...patch }))
              }
            />
            {step === 0 && (
              <>
                <DraftPhoneConsent />
                {photosField}
              </>
            )}
          </>
        )}
        renderReview={(edit) => (
          <>
            {photosField}
            <ReviewSection title="Business information" step={0} edit={edit}>
              <ReviewFacts
                items={[
                  ["Business name", draft.name],
                  ["Description", draft.description],
                  [
                    "Location",
                    [
                      draft.premises && draft.address,
                      listingLocation(draft.location, draft.region),
                      draft.country,
                    ]
                      .filter(Boolean)
                      .join(", "),
                  ],
                  ["Operating areas", draft.areas],
                  ["Contact name", draft.contactName],
                  ["Phone", draft.phone],
                  ["WhatsApp", draft.samePhone ? draft.phone : draft.whatsapp],
                  ["Email", draft.email],
                  ["Website", draft.website],
                  [
                    "Delivery",
                    draft.delivery ? draft.coverage || "Available" : "No",
                  ],
                ]}
              />
              {draft.hours?.map((h) => (
                <p key={h.day}>
                  {h.day} · {h.open ? h.opens + " – " + h.closes : "Closed"}
                </p>
              ))}
            </ReviewSection>
            <ReviewSection title="Type & categories" step={1} edit={edit}>
              <p>{types.find(([key]) => key === draft.type)?.[1]}</p>
              {draft.offerings.map((o) => (
                <p key={o.id}>
                  <strong>{serviceLabel(o.category)}</strong>
                  {o.description && " · " + o.description}
                  {o.price && " · From " + optionalPrice(o.price)}
                </p>
              ))}
            </ReviewSection>
          </>
        )}
      />
    </DraftController>
  );
}
