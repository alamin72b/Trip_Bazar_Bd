"use client";

import { useMemo, useState, type FormEvent, type HTMLInputTypeAttribute, type ReactNode } from "react";
import Link from "next/link";
import { Icon } from "@/components/icons";
import { site, type Service } from "@/lib/site";

type Values = Record<string, string>;
type Errors = Record<string, string>;

type FieldProps = {
  id: string;
  label: string;
  required?: boolean;
  hint?: string;
  error?: string;
  children: ReactNode;
  full?: boolean;
  labelAsText?: boolean;
};

function Field({ id, label, required, hint, error, children, full, labelAsText }: FieldProps) {
  return (
    <div className={`form-field ${full ? "form-field-full" : ""}`}>
      {labelAsText ? (
        <span className="field-label" id={`${id}-label`}>
          {label}{required && <span className="required-mark"> *</span>}
        </span>
      ) : (
        <label className="field-label" htmlFor={id}>
          {label}{required && <span className="required-mark"> *</span>}
        </label>
      )}
      {children}
      {hint && <span className="field-hint">{hint}</span>}
      {error && <span className="field-error" role="alert">{error}</span>}
    </div>
  );
}

function TextInput({
  id, value, onChange, type = "text", placeholder, min, maxLength, autoComplete,
}: {
  id: string; value: string; onChange: (value: string) => void; type?: HTMLInputTypeAttribute;
  placeholder?: string; min?: string; maxLength?: number; autoComplete?: string;
}) {
  return (
    <input
      id={id}
      name={id}
      type={type}
      value={value}
      placeholder={placeholder}
      min={min}
      maxLength={maxLength}
      autoComplete={autoComplete}
      onChange={(event) => onChange(event.target.value)}
      className="form-control"
    />
  );
}

function SelectInput({
  id, value, onChange, options, placeholder = "Choose an option",
}: {
  id: string; value: string; onChange: (value: string) => void; options: string[]; placeholder?: string;
}) {
  return (
    <div className="select-wrap">
      <select id={id} name={id} value={value} onChange={(event) => onChange(event.target.value)} className="form-control">
        <option value="">{placeholder}</option>
        {options.map((option) => <option key={option} value={option}>{option}</option>)}
      </select>
      <Icon name="chevron-down" size={16} />
    </div>
  );
}

function RadioChoices({
  name, value, onChange, options, labelId,
}: {
  name: string; value: string; onChange: (value: string) => void; options: string[]; labelId: string;
}) {
  return (
    <div id={name} className="radio-choices" role="radiogroup" aria-labelledby={labelId} tabIndex={-1}>
      {options.map((option) => (
        <label className={`radio-choice ${value === option ? "selected" : ""}`} key={option}>
          <input type="radio" name={name} value={option} checked={value === option} onChange={() => onChange(option)} />
          <span>{option}</span>
        </label>
      ))}
    </div>
  );
}

function Counter({
  id, value, onChange, min = 0, max = 12,
}: { id: string; value: string; onChange: (value: string) => void; min?: number; max?: number }) {
  const count = Number(value || 0);
  return (
    <div id={id} className="counter-control" role="group" aria-labelledby={`${id}-label`} tabIndex={-1}>
      <button type="button" aria-label={`Decrease ${id}`} onClick={() => onChange(String(Math.max(min, count - 1)))} disabled={count <= min}>−</button>
      <output aria-live="polite">{count}</output>
      <button type="button" aria-label={`Increase ${id}`} onClick={() => onChange(String(Math.min(max, count + 1)))} disabled={count >= max}>+</button>
    </div>
  );
}

function initialValues(service: Service): Values {
  const common = { customerName: "", phone: "", notes: "", consent: "" };
  switch (service.id) {
    case "air": return { ...common, tripType: "One-way", origin: "", destination: "", departureDate: "", flexibleDate: "", returnDate: "", adults: "1", children: "0", infants: "0", cabinClass: "Economy", baggagePreference: "", preferredAirline: "" };
    case "indian-train": return { ...common, journeyType: "One-way", from: "", to: "", journeyDate: "", returnDate: "", coachClass: "3A", passengers: "1", quota: "Best available", trainPreference: "", berthPreference: "" };
    case "haramain": return { ...common, journeyType: "One-way", from: "", to: "", travelDate: "", returnDate: "", returnFrom: "", returnTo: "", timeWindow: "", adults: "1", children: "0", infants: "0", travelClass: "Economy", assistance: "" };
    case "medical-visa": return { ...common, assistanceNeeded: "Not sure", hospital: "", otherHospital: "", invitationStatus: "Not sure", attendants: "0", ivacZone: "", timeframe: "Within one month", relatedHelp: "" };
    case "global-visa": return { ...common, destination: "", visaPurpose: "Tourist / Visit", profession: "", applicants: "1", travelMonth: "", previousTravel: "" };
    case "hotels": return { ...common, inquiryType: "Hotel only", destination: "", checkIn: "", checkOut: "", adults: "1", children: "0", rooms: "1", hotelCategory: "Not sure", locationPreference: "", packageInclusions: "" };
  }
}

const fieldOrder: Record<Service["id"], [string, string][]> = {
  air: [
    ["tripType", "Trip type"], ["origin", "From"], ["destination", "To"], ["departureDate", "Departure date"],
    ["flexibleDate", "Flexible dates"], ["returnDate", "Return date"], ["adults", "Adults"], ["children", "Children"],
    ["infants", "Infants"], ["cabinClass", "Cabin class"], ["baggagePreference", "Baggage / fare preference"], ["preferredAirline", "Preferred airline"],
  ],
  "indian-train": [
    ["journeyType", "Journey type"], ["from", "From station"], ["to", "To station"], ["journeyDate", "Journey date"],
    ["returnDate", "Return date"], ["coachClass", "Coach class"], ["passengers", "Passenger count"], ["quota", "Quota preference"],
    ["trainPreference", "Train preference"], ["berthPreference", "Berth preference"],
  ],
  haramain: [
    ["journeyType", "Journey type"], ["from", "Departure station"], ["to", "Arrival station"], ["travelDate", "Travel date"],
    ["returnFrom", "Return departure station"], ["returnTo", "Return arrival station"], ["returnDate", "Return date"], ["timeWindow", "Preferred time"],
    ["adults", "Adults"], ["children", "Children"], ["infants", "Infants"], ["travelClass", "Class"], ["assistance", "Assistance"],
  ],
  "medical-visa": [
    ["assistanceNeeded", "Assistance needed"], ["hospital", "Hospital / city"], ["otherHospital", "Other hospital"],
    ["invitationStatus", "Invitation letter status"], ["attendants", "Number of attendants"], ["ivacZone", "Preferred IVAC / mission zone"],
    ["timeframe", "Expected timeframe"], ["relatedHelp", "Related travel help"],
  ],
  "global-visa": [
    ["destination", "Destination country"], ["visaPurpose", "Visa purpose"], ["profession", "Applicant profession"],
    ["applicants", "Number of applicants"], ["travelMonth", "Planned travel month"], ["previousTravel", "Previous international travel"],
  ],
  hotels: [
    ["inquiryType", "Inquiry type"], ["destination", "Destination / area"], ["checkIn", "Check-in / travel date"],
    ["checkOut", "Check-out date"], ["adults", "Adults"], ["children", "Children"], ["rooms", "Number of rooms"],
    ["hotelCategory", "Hotel category / budget"], ["locationPreference", "Location preference"], ["packageInclusions", "Package inclusion preference"],
  ],
};

function buildMessage(service: Service, values: Values) {
  const lines = [
    "Assalamu Alaikum TRIP BAZAR BD,",
    "",
    `[${service.shortName.toUpperCase()} INQUIRY]`,
    "",
    `I would like to enquire about ${service.shortName.toLowerCase()}.`,
    "",
  ];
  const hasReturn = values.tripType === "Round-trip" || values.journeyType === "Return";
  for (const [key, label] of fieldOrder[service.id]) {
    if (["air", "indian-train", "haramain"].includes(service.id) && !hasReturn && ["returnDate", "returnFrom", "returnTo"].includes(key)) continue;
    if (key === "otherHospital" && values.hospital !== "Other") continue;
    const value = values[key]?.trim();
    if (!value) continue;
    if (key === "flexibleDate" && value !== "yes") continue;
    lines.push(`${label}: ${key === "flexibleDate" ? "Yes" : value}`);
  }
  if (service.id === "air" || service.id === "hotels") {
    const childCount = Number(values.children || 0);
    for (let i = 1; i <= childCount; i += 1) {
      const age = values[`childAge${i}`]?.trim();
      if (age) lines.push(`Child ${i} age: ${age}`);
    }
  }
  if (values.notes?.trim()) lines.push(`Additional notes: ${values.notes.trim()}`);
  lines.push("", `Name: ${values.customerName.trim()}`, `WhatsApp / Mobile: ${values.phone.trim()}`);
  lines.push("", "Please check the current availability / requirements and send me a quotation. Thank you!");
  return lines.join("\n");
}

function validate(service: Service, values: Values): Errors {
  const errors: Errors = {};
  const required: Record<Service["id"], string[]> = {
    air: ["tripType", "origin", "destination", "departureDate", "cabinClass"],
    "indian-train": ["journeyType", "from", "to", "journeyDate", "coachClass", "passengers"],
    haramain: ["journeyType", "from", "to", "travelDate", "travelClass"],
    "medical-visa": ["assistanceNeeded", "hospital", "invitationStatus", "attendants", "ivacZone", "timeframe"],
    "global-visa": ["destination", "visaPurpose", "profession", "applicants", "travelMonth"],
    hotels: ["inquiryType", "destination", "checkIn", "checkOut", "adults", "children", "rooms"],
  };
  for (const key of required[service.id]) {
    if (!values[key]?.trim()) errors[key] = "This field is required.";
  }
  if (!values.customerName.trim()) errors.customerName = "Enter your name.";
  if (!values.phone.trim()) errors.phone = "Enter your mobile / WhatsApp number.";
  else {
    const digits = values.phone.replace(/\D/g, "");
    if (digits.length < 8 || digits.length > 15) errors.phone = "Enter a valid phone number with country code if needed.";
  }
  if (values.consent !== "yes") errors.consent = "Please agree before preparing the WhatsApp inquiry.";

  const now = new Date();
  const hasReturn = values.tripType === "Round-trip" || values.journeyType === "Return";
  const localToday = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
  const dateKeys = ["departureDate", "journeyDate", "travelDate", "returnDate", "checkIn", "checkOut"];
  for (const key of dateKeys) {
    if (key === "returnDate" && ["air", "indian-train", "haramain"].includes(service.id) && !hasReturn) continue;
    if (values[key] && values[key] < localToday) errors[key] = "Choose today or a future date.";
  }
  const currentMonth = localToday.slice(0, 7);
  if (values.travelMonth && values.travelMonth < currentMonth) errors.travelMonth = "Choose the current or a future month.";

  if (service.id === "air") {
    if (values.origin.trim().toLowerCase() === values.destination.trim().toLowerCase() && values.origin.trim()) errors.destination = "From and To must be different.";
    if (values.tripType === "Round-trip") {
      if (!values.returnDate) errors.returnDate = "Enter the return date.";
      else if (values.returnDate < values.departureDate) errors.returnDate = "Return date cannot be before departure.";
    }
    if (Number(values.adults || 0) + Number(values.children || 0) + Number(values.infants || 0) < 1) errors.adults = "Add at least one passenger.";
    for (let i = 1; i <= Number(values.children || 0); i += 1) {
      const age = values[`childAge${i}`];
      if (age === undefined || age === "") errors[`childAge${i}`] = "Enter this child's age.";
      else if (!/^\d{1,2}$/.test(age) || Number(age) > 17) errors[`childAge${i}`] = "Enter an age from 0 to 17.";
    }
  }
  if (service.id === "indian-train") {
    if (values.from.trim().toLowerCase() === values.to.trim().toLowerCase() && values.from.trim()) errors.to = "Origin and destination must be different.";
    if (Number(values.passengers) < 1) errors.passengers = "At least one passenger is required.";
    if (values.journeyType === "Return") {
      if (!values.returnDate) errors.returnDate = "Enter the return date.";
      else if (values.returnDate < values.journeyDate) errors.returnDate = "Return date cannot be before the journey date.";
    }
  }
  if (service.id === "haramain") {
    if (values.from.trim().toLowerCase() === values.to.trim().toLowerCase() && values.from.trim()) errors.to = "Departure and arrival stations must be different.";
    if (Number(values.adults || 0) + Number(values.children || 0) + Number(values.infants || 0) < 1) errors.adults = "Add at least one passenger.";
    if (values.journeyType === "Return") {
      if (!values.returnFrom.trim()) errors.returnFrom = "Enter the return departure station.";
      if (!values.returnTo.trim()) errors.returnTo = "Enter the return arrival station.";
      if (values.returnFrom.trim().toLowerCase() === values.returnTo.trim().toLowerCase() && values.returnFrom.trim()) errors.returnTo = "Return stations must be different.";
      if (!values.returnDate) errors.returnDate = "Enter the return date.";
      else if (values.returnDate < values.travelDate) errors.returnDate = "Return date cannot be before the travel date.";
    }
  }
  if (service.id === "medical-visa" && values.hospital === "Other") {
    if (!values.otherHospital.trim()) errors.otherHospital = "Enter the hospital or city.";
  }
  if (service.id === "global-visa" && Number(values.applicants) < 1) errors.applicants = "At least one applicant is required.";
  if (service.id === "hotels") {
    if (Number(values.adults || 0) + Number(values.children || 0) < 1) errors.adults = "Add at least one adult or child.";
    if (Number(values.rooms) < 1) errors.rooms = "At least one room is required.";
    if (values.checkOut && values.checkIn && values.checkOut <= values.checkIn) errors.checkOut = "Check-out must be after check-in.";
    for (let i = 1; i <= Number(values.children || 0); i += 1) {
      const age = values[`childAge${i}`];
      if (age === undefined || age === "") errors[`childAge${i}`] = "Enter this child's age.";
      else if (!/^\d{1,2}$/.test(age) || Number(age) > 17) errors[`childAge${i}`] = "Enter an age from 0 to 17.";
    }
  }
  return errors;
}

export function ServiceForm({ service }: { service: Service }) {
  const [values, setValues] = useState<Values>(() => initialValues(service));
  const [errors, setErrors] = useState<Errors>({});
  const [step, setStep] = useState<"form" | "preview">("form");
  const [copyState, setCopyState] = useState("");

  const set = (key: string, value: string) => {
    setValues((current) => ({ ...current, [key]: value }));
    if (errors[key]) setErrors((current) => ({ ...current, [key]: "" }));
  };
  const message = useMemo(() => buildMessage(service, values), [service, values]);
  const whatsappUrl = `https://wa.me/${site.whatsapp}?text=${encodeURIComponent(message)}`;
  const roundTrip = values.tripType === "Round-trip" || values.journeyType === "Return";

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const nextErrors = validate(service, values);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      const firstError = document.getElementById(Object.keys(nextErrors)[0]);
      firstError?.focus();
      return;
    }
    setCopyState("");
    setStep("preview");
  }

  async function copyMessage() {
    try {
      if (!navigator.clipboard?.writeText) throw new Error("Clipboard is unavailable");
      await navigator.clipboard.writeText(message);
      setCopyState("Message copied. You can paste it into WhatsApp.");
    } catch {
      setCopyState("Copy is not available in this browser. Select the message above and copy it manually.");
    }
  }

  const input = (key: string, label: string, type = "text", placeholder?: string, required = false, hint?: string, full = false) => (
    <Field key={key} id={key} label={label} required={required} hint={hint} error={errors[key]} full={full}>
      <TextInput id={key} value={values[key] ?? ""} onChange={(value) => set(key, value)} type={type} placeholder={placeholder} autoComplete={key === "customerName" ? "name" : key === "phone" ? "tel" : undefined} />
    </Field>
  );
  const select = (key: string, label: string, options: string[], required = false, hint?: string, full = false) => (
    <Field key={key} id={key} label={label} required={required} hint={hint} error={errors[key]} full={full}>
      <SelectInput id={key} value={values[key] ?? ""} onChange={(value) => set(key, value)} options={options} />
    </Field>
  );
  const radios = (key: string, label: string, options: string[], required = false, full = false) => (
    <Field key={key} id={key} label={label} required={required} error={errors[key]} full={full} labelAsText>
      <RadioChoices name={key} value={values[key] ?? ""} onChange={(value) => set(key, value)} options={options} labelId={`${key}-label`} />
    </Field>
  );
  const counter = (key: string, label: string, min = 0, max = 12, full = false) => (
    <Field key={key} id={key} label={label} error={errors[key]} full={full} labelAsText>
      <Counter id={key} value={values[key] ?? "0"} onChange={(value) => set(key, value)} min={min} max={max} />
    </Field>
  );
  const childAges = (count: number) => Array.from({ length: count }, (_, index) =>
    input(`childAge${index + 1}`, `Child ${index + 1} age`, "number", "Age in years", true, "Enter an age from 0 to 17.")
  );

  if (step === "preview") {
    return (
      <section className="form-card preview-card" aria-labelledby="preview-title">
        <div className="form-card-top">
          <span className="form-kicker"><Icon name="message" size={15} /> STEP 2 OF 2</span>
          <span className="form-status"><Icon name="check" size={14} /> Ready to review</span>
        </div>
        <h2 id="preview-title">Review your WhatsApp message</h2>
        <p className="form-intro">Check the details below before continuing. You can go back and edit anything.</p>
        <label className="field-label" htmlFor="message-preview">Your prepared inquiry</label>
        <textarea id="message-preview" className="message-preview" value={message} readOnly rows={Math.min(22, Math.max(13, message.split("\n").length + 2))} />
        {copyState && <p className="copy-feedback" role="status">{copyState}</p>}
        <div className="preview-actions">
          <button className="button button-outline" type="button" onClick={() => setStep("form")}>Back to edit</button>
          <button className="button button-outline" type="button" onClick={copyMessage}><Icon name="copy" size={16} /> Copy text</button>
          <a className="button button-whatsapp" href={whatsappUrl} target="_blank" rel="noreferrer"><Icon name="message" size={17} /> Continue to WhatsApp <Icon name="arrow-up-right" size={15} /></a>
        </div>
        <div className="handoff-note">
          <span className="handoff-icon"><Icon name="info" size={18} /></span>
          <p><strong>Your message is ready.</strong> WhatsApp will open with the details you entered. Please review the message and press <strong>Send</strong> in WhatsApp. Your inquiry is not submitted until you send it.</p>
        </div>
        <a className="call-fallback" href={`tel:${site.phone}`}><Icon name="phone" size={16} /> Prefer to call? {site.phoneDisplay}</a>
      </section>
    );
  }

  return (
    <section className="form-card" aria-labelledby="form-title">
      <div className="form-card-top">
        <span className="form-kicker"><span className="step-dot" /> STEP 1 OF 2</span>
        <span className="form-time"><Icon name="clock" size={14} /> About 2–3 minutes</span>
      </div>
      <h2 id="form-title">Tell us what you need</h2>
      <p className="form-intro">Complete the details below. Your information stays in this page until you choose to open WhatsApp.</p>
      <form onSubmit={onSubmit} noValidate>
        {service.id === "air" && <>
          <div className="form-section-heading"><span>01</span><h3>Your journey</h3></div>
          <div className="form-grid">
            {radios("tripType", "Trip type", ["One-way", "Round-trip"], true, true)}
            {input("origin", "From city / airport", "text", "e.g. Dhaka", true)}
            {input("destination", "To city / airport", "text", "e.g. Jeddah", true)}
            {input("departureDate", "Departure date", "date", undefined, true)}
            <Field id="flexibleDate" label="Date flexibility" hint="Choose this if nearby dates may also work." labelAsText>
              <label className="checkbox-row"><input id="flexibleDate" name="flexibleDate" type="checkbox" checked={values.flexibleDate === "yes"} onChange={(event) => set("flexibleDate", event.target.checked ? "yes" : "")} /> My dates are flexible</label>
            </Field>
            {roundTrip && input("returnDate", "Return date", "date", undefined, true)}
          </div>
          <div className="form-section-heading"><span>02</span><h3>Passengers & preferences</h3></div>
          <div className="form-grid">
            {counter("adults", "Adults", 0)}{counter("children", "Children", 0)}{counter("infants", "Infants", 0)}
            {Number(values.children) > 0 && <div className="child-age-group"><p className="field-label">Child ages <span className="required-mark">*</span></p><div className="form-grid">{childAges(Number(values.children))}</div></div>}
            {select("cabinClass", "Cabin class", ["Economy", "Business", "First"], true)}
            {select("baggagePreference", "Baggage / fare preference", ["Standard baggage", "30kg+ checked baggage", "Worker / labour fare", "Student fare", "Refundable / flexible fare", "Need advice"])}
            {input("preferredAirline", "Preferred airline (optional)", "text", "Airline name", false, undefined, true)}
          </div>
        </>}

        {service.id === "indian-train" && <>
          <div className="form-section-heading"><span>01</span><h3>Journey details</h3></div>
          <div className="form-grid">
            {radios("journeyType", "Journey type", ["One-way", "Return"], true, true)}
            {input("from", "From station", "text", "Station name; code if known", true)}
            {input("to", "To station", "text", "Station name; code if known", true)}
            {input("journeyDate", "Journey date", "date", undefined, true)}
            {roundTrip && input("returnDate", "Return date", "date", undefined, true)}
          </div>
          <div className="form-section-heading"><span>02</span><h3>Class & preferences</h3></div>
          <div className="form-grid">
            {select("coachClass", "Coach class", ["SL", "3A", "2A", "1A", "CC", "EC"], true, "Class options are subject to current service and route availability.")}
            {input("passengers", "Passenger count", "number", "1", true)}
            {select("quota", "Quota preference", ["Best available", "General", "Foreign Tourist", "Tatkal", "Need advice"])}
            {input("trainPreference", "Train preference (optional)", "text", "Train name or number")}
            {input("berthPreference", "Berth preference (optional)", "text", "e.g. Lower berth", false, undefined, true)}
          </div>
        </>}

        {service.id === "haramain" && <>
          <div className="form-section-heading"><span>01</span><h3>Journey details</h3></div>
          <div className="form-grid">
            {radios("journeyType", "Journey type", ["One-way", "Return"], true, true)}
            {input("from", "Departure station", "text", "e.g. Makkah", true, "Enter the exact station you intend to use.")}
            {input("to", "Arrival station", "text", "e.g. Madinah", true)}
            {input("travelDate", "Travel date", "date", undefined, true)}
            {roundTrip && <>
              {input("returnFrom", "Return departure station", "text", "e.g. Madinah", true)}
              {input("returnTo", "Return arrival station", "text", "e.g. Makkah", true)}
              {input("returnDate", "Return date", "date", undefined, true)}
            </>}
            {select("timeWindow", "Preferred time window", ["Morning", "Afternoon", "Evening", "Match flight arrival", "Flexible"])}
          </div>
          <div className="form-section-heading"><span>02</span><h3>Passengers & class</h3></div>
          <div className="form-grid">
            {counter("adults", "Adults", 0)}{counter("children", "Children", 0)}{counter("infants", "Infants", 0)}
            {select("travelClass", "Class", ["Economy", "Business"], true)}
            {select("assistance", "Assistance needed", ["No special assistance", "Wheelchair assistance", "Elderly traveller assistance", "Other assistance", "Need advice"], false, undefined, true)}
          </div>
        </>}

        {service.id === "medical-visa" && <>
          <div className="form-section-heading"><span>01</span><h3>Medical travel coordination</h3></div>
          <div className="form-grid">
            {select("assistanceNeeded", "Assistance needed", ["Hospital invitation coordination", "Visa and IVAC guidance", "Both", "Not sure"], true, undefined, true)}
            {select("hospital", "Hospital / city", ["CMC Vellore", "Apollo Chennai", "Apollo Kolkata", "Narayana", "Manipal", "Fortis", "Other", "Need recommendation"], true)}
            {values.hospital === "Other" && input("otherHospital", "Hospital or city name", "text", "Enter hospital or city", true)}
            {select("invitationStatus", "Hospital invitation letter", ["Already have one", "Need assistance", "Not sure"], true)}
            {select("attendants", "Number of attendants", ["0", "1", "2", "3"], true)}
            {select("ivacZone", "Preferred IVAC / mission zone", ["Dhaka", "Chattogram", "Sylhet", "Rajshahi", "Khulna", "Not sure"], true, "The current application jurisdiction and service availability must be confirmed.")}
            {select("timeframe", "Expected timeframe", ["Urgent", "Within one month", "Later", "Not decided"], true)}
            {select("relatedHelp", "Related travel help (optional)", ["Indian train ticket", "Air ticket", "Hospital-area hotel", "More than one service", "Not needed yet"], false, undefined, true)}
          </div>
          <div className="privacy-inline"><Icon name="shield" size={17} /><span>Do not enter a diagnosis, medical history, passport number or identity-document details. No medical or identity uploads are accepted.</span></div>
        </>}

        {service.id === "global-visa" && <>
          <div className="form-section-heading"><span>01</span><h3>Your visa inquiry</h3></div>
          <div className="form-grid">
            {input("destination", "Destination country", "text", "Enter a country", true, "The agency's currently supported destination list must be confirmed.", true)}
            {select("visaPurpose", "Visa purpose", ["Tourist / Visit", "Business", "Family visit", "Student", "Other"], true)}
            {select("profession", "Applicant profession", ["Job holder", "Business owner", "Government employee", "Student", "Homemaker / Sponsored", "Other"], true)}
            {input("applicants", "Number of applicants", "number", "1", true)}
            {input("travelMonth", "Planned travel month", "month", undefined, true)}
            {select("previousTravel", "Previous international travel (optional)", ["First trip", "Some travel history", "Extensive travel history", "Prefer to discuss"])}
          </div>
          <div className="privacy-inline"><Icon name="shield" size={17} /><span>Do not enter passport numbers, NID numbers, bank information or document details in this inquiry.</span></div>
        </>}

        {service.id === "hotels" && <>
          <div className="form-section-heading"><span>01</span><h3>Stay or package details</h3></div>
          <div className="form-grid">
            {select("inquiryType", "Inquiry type", ["Hotel only", "Tour package", "Umrah accommodation", "Umrah package (where offered)", "Land package", "Full package (confirm inclusions)"], true, undefined, true)}
            {input("destination", "Destination / area", "text", "City, area or hospital", true, undefined, true)}
            {input("checkIn", "Check-in / travel date", "date", undefined, true)}
            {input("checkOut", "Check-out date", "date", undefined, true)}
          </div>
          <div className="form-section-heading"><span>02</span><h3>Guests & preferences</h3></div>
          <div className="form-grid">
            {counter("adults", "Adults", 0)}{counter("children", "Children", 0)}{counter("rooms", "Rooms", 1, 12)}
            {Number(values.children) > 0 && <div className="child-age-group"><p className="field-label">Child ages <span className="required-mark">*</span></p><div className="form-grid">{childAges(Number(values.children))}</div></div>}
            {select("hotelCategory", "Hotel category / budget", ["Budget", "3-star", "4-star", "5-star", "Not sure"])}
            {input("locationPreference", "Location preference (optional)", "text", "Near hospital, Haram, transport…", false, undefined, true)}
            {select("packageInclusions", "Package inclusion preference", ["Airfare included", "Land package only", "Visa assistance", "Flexible / need advice"], false, "The final quotation will state exactly what is included and excluded.", true)}
          </div>
        </>}

        <div className="form-section-heading"><span>03</span><h3>Your contact details</h3></div>
        <div className="form-grid">
          {input("customerName", "Your name", "text", "Enter your name", true)}
          {input("phone", "WhatsApp / mobile number", "tel", "+880 1XXXXXXXXX", true, "Include your country code for an international number.")}
          <Field id="notes" label="Additional notes (optional)" hint="Maximum 200 characters. Please do not enter passport, NID, bank or medical information." full error={errors.notes}>
            <textarea id="notes" name="notes" className="form-control textarea-control" rows={3} maxLength={200} value={values.notes} onChange={(event) => set("notes", event.target.value)} placeholder="Anything else the team should know?" />
            <span className="character-count">{values.notes.length}/200</span>
          </Field>
        </div>
        <div className={`consent-block ${errors.consent ? "consent-error" : ""}`}>
          <label className="checkbox-row consent-row">
            <input id="consent" name="consent" type="checkbox" checked={values.consent === "yes"} onChange={(event) => set("consent", event.target.checked ? "yes" : "")} />
            <span>I agree to share the inquiry details I entered with TRIP BAZAR BD through WhatsApp so the team can respond. See <Link href="/privacy" target="_blank">Privacy Notice</Link>.</span>
          </label>
          {errors.consent && <span className="field-error" role="alert">{errors.consent}</span>}
        </div>
        <button className="button button-dark button-wide" type="submit">Review WhatsApp Message <Icon name="arrow-right" size={17} /></button>
        <p className="form-submit-note">Your details are not sent to a server. You will review the message before WhatsApp opens.</p>
      </form>
    </section>
  );
}
