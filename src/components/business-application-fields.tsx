import { RegionSelect } from "@grandline/ui/location";
import { useContext } from "react";
import {
  ApplicationField as Field,
  ApplicationValidation,
} from "./application-fields";
import {
  types,
  days,
  type BusinessApplication,
} from "../lib/business-application";
import { categories, groups } from "../lib/categories";
type Props = {
  draft: BusinessApplication;
  step: number;
  locked?: boolean;
  update: (patch: Partial<BusinessApplication>) => void;
};
export function BusinessApplicationFields({
  draft: d,
  step,
  update,
  locked,
}: Props) {
  const { errors, clear } = useContext(ApplicationValidation);
  function input(
    key: keyof BusinessApplication,
    label: string,
    maxLength = 120,
    type = "text",
    hint = "",
  ) {
    return (
      <Field name={key} label={label} hint={hint}>
        <input
          type={type}
          maxLength={maxLength}
          value={String(d[key])}
          onChange={(e) => update({ [key]: e.target.value })}
        />
      </Field>
    );
  }
  const areas = input(
    "areas",
    "Operating areas" +
      (d.premises && !["mobile", "online", "individual"].includes(d.type)
        ? " (optional)"
        : ""),
    500,
    "text",
    "Separate towns or districts with commas.",
  );
  if (step === 0)
    return (
      <>
        <div className="application-form-grid">
          <Field name="premises" label="Do customers visit your premises?">
            <select
              value={d.premises ? "yes" : "no"}
              onChange={(e) => update({ premises: e.target.value === "yes" })}
            >
              <option value="no">No</option>
              <option value="yes">Yes</option>
            </select>
          </Field>
          {input(
            "name",
            "Business or provider name",
            120,
            "text",
            "Your own or trading name is fine.",
          )}
          <div className="application-wide">
            <Field
              name="description"
              label="Business description"
              hint="Use at least 10 characters."
            >
              <textarea
                maxLength={2000}
                value={d.description}
                onChange={(e) => update({ description: e.target.value })}
              />
            </Field>
          </div>
          {input("country", "Country", 100)}
          <RegionSelect value={d.region} place={d.location} onChange={(region) => update({ region })} />
          {input("location", "City or district", d.region ? 103 : 120)}
          {d.premises && input("address", "Street address (optional)", 300)}
          {areas}
          {input("contactName", "Contact name")}
          {input("phone", "Phone", 30, "tel")}
          <div>
            <label className="draft-phone-consent">
              <input
                type="checkbox"
                checked={d.samePhone}
                onChange={(e) => {
                  clear("whatsapp");
                  update({ samePhone: e.target.checked });
                }}
              />
              WhatsApp same as phone
            </label>
            {!d.samePhone &&
              input(
                "whatsapp",
                "WhatsApp (optional)",
                30,
                "tel",
                "Include the country code.",
              )}
          </div>
          {input("email", "Email (optional)", 254, "email")}
          {input("website", "Website or social link (optional)", 500, "url")}
          <Field name="delivery" label="Do you offer delivery?">
            <select
              value={d.delivery ? "yes" : "no"}
              onChange={(e) => update({ delivery: e.target.value === "yes" })}
            >
              <option value="no">No</option>
              <option value="yes">Yes</option>
            </select>
          </Field>
          {d.delivery && input("coverage", "Delivery coverage (optional)", 500)}
        </div>
        <label className="draft-phone-consent">
          <input
            type="checkbox"
            checked={!!d.hours}
            onChange={(e) =>
              update({
                hours: e.target.checked
                  ? days.map((day) => ({
                      day,
                      open: false,
                      opens: "",
                      closes: "",
                    }))
                  : null,
              })
            }
          />
          Add opening hours
        </label>
        {d.hours?.map((h) => {
          const change = (patch: Partial<typeof h>) => {
            clear(h.day);
            update({
              hours:
                d.hours?.map((item) =>
                  item.day === h.day ? { ...item, ...patch } : item,
                ) ?? null,
            });
          };
          return (
            <fieldset key={h.day} className="listing-day">
              <legend>{h.day}</legend>
              <label className="draft-phone-consent">
                <input
                  type="checkbox"
                  checked={h.open}
                  aria-label={h.day + " open"}
                  onChange={(e) => change({ open: e.target.checked })}
                />
                {h.open ? "Open" : "Closed"}
              </label>
              {h.open &&
                (["opens", "closes"] as const).map((k) => (
                  <Field
                    key={k}
                    name={k === "opens" ? h.day : h.day + k}
                    label={h.day + (k === "opens" ? " opens" : " closes")}
                  >
                    <input
                      type="time"
                      value={h[k]}
                      onChange={(e) => change({ [k]: e.target.value })}
                    />
                  </Field>
                ))}
            </fieldset>
          );
        })}
      </>
    );
  return (
    <>
      <fieldset disabled={locked}>
        <legend>Business type</legend>
        <div className="listing-choices">
          {types.map(([key, name, example]) => (
            <label key={key} className="listing-choice">
              <input
                type="radio"
                name="business-type"
                checked={d.type === key}
                aria-invalid={!!errors["type"]}
                onChange={() => {
                  clear("type");
                  update({ type: key });
                }}
              />
              <span>
                {name}
                <small>{example}</small>
              </span>
            </label>
          ))}
        </div>
        {errors["type"] && <p className="field-error">{errors["type"]}</p>}
      </fieldset>
      {d.premises &&
        !locked &&
        ["online", "mobile", "individual"].includes(d.type) &&
        areas}
      <p>
        Choose all categories that apply. Notes and starting prices are
        optional.
      </p>
      {errors["offerings"] && (
        <p className="field-error">{errors["offerings"]}</p>
      )}
      {groups.map(([group, title]) => (
        <fieldset key={group}>
          <legend>{title}</legend>
          <div className="listing-choices">
            {categories
              .filter((row) => row[3] === group)
              .map(([category, label]) => {
                const selected = d.offerings.filter(
                  (o) => o.category === category,
                );
                return (
                  <div key={category}>
                    <label className="listing-choice">
                      <input
                        type="checkbox"
                        checked={!!selected.length}
                        aria-invalid={!!errors["offerings"]}
                        onChange={(e) => {
                          clear("offerings");
                          update({
                            offerings: e.target.checked
                              ? [
                                  ...d.offerings,
                                  {
                                    id: category,
                                    category,
                                    description: "",
                                    price: "",
                                  },
                                ]
                              : d.offerings.filter(
                                  (o) => o.category !== category,
                                ),
                          });
                        }}
                      />
                      {label}
                    </label>
                    {selected.map((o) => {
                      const index = d.offerings.indexOf(o);
                      return (
                        <div key={o.id}>
                          {(["description", "price"] as const).map((k) => (
                            <Field
                              key={k}
                              name={k + index}
                              label={
                                label + (k === "price" ? " from MK" : " note")
                              }
                            >
                              <input
                                inputMode={k === "price" ? "numeric" : "text"}
                                maxLength={k === "price" ? 16 : 2000}
                                value={o[k]}
                                onChange={(e) =>
                                  update({
                                    offerings: d.offerings.map((item) =>
                                      item === o
                                        ? { ...item, [k]: e.target.value }
                                        : item,
                                    ),
                                  })
                                }
                              />
                            </Field>
                          ))}
                        </div>
                      );
                    })}
                  </div>
                );
              })}
          </div>
        </fieldset>
      ))}
    </>
  );
}
