# TRIP BAZAR BD — Product and Frontend Handoff

## Product definition

A travel-information and inquiry-generation website. The website helps a visitor understand a service, enter non-sensitive initial details, review a prepared WhatsApp message and contact the agency. The business manually checks availability and sends a quotation through its human-operated process.

## Scope included

- Homepage and six service pages.
- About, Contact, FAQ, Privacy Notice and Terms pages.
- Responsive desktop/tablet/mobile styling.
- Six separate form schemas.
- Conditional return fields and child ages.
- Passenger, applicant and room counters/inputs.
- Required common contact fields and consent.
- Client-side validation.
- WhatsApp message review, edit, copy and handoff.
- Telephone fallback.
- Search metadata, sitemap and robots routes.

## Explicitly excluded

Instant booking, live flight or train search, hotel inventory, online checkout, payments, ticket issuance, accounts, customer portal, booking tracking, admin portal, CRM, API, database, server-side form submission, webhook, spreadsheet lead logging, document uploads, analytics and customer status tracking.

## Form inventory

### Air tickets
Trip type, origin, destination, departure date, flexible-date option, conditional return date, adults, children, child ages, infants, cabin class, baggage/fare preference, preferred airline, contact details, optional notes and consent.

### Indian train tickets
Journey type, from/to stations, journey date, conditional return date, coach class, passenger count, quota preference, train preference, berth preference, contact details, optional notes and consent. Station codes are optional text, not the only means of naming a station.

### Haramain train
Journey type, departure/arrival stations, date, conditional return stations/date, preferred time, adults, children, infants, class, assistance, contact details, optional notes and consent. Station values are entered as text pending owner verification.

### Indian medical visa assistance
Assistance needed, hospital/city, conditional other-hospital text, invitation-letter status, attendant count, IVAC/mission-zone preference, timeframe, related travel help, contact details, optional notes and consent. No diagnosis, medical history, medical records, prescription or file upload.

### Global visa assistance
Destination, purpose, profession, applicant count, planned travel month, previous travel history, contact details, optional notes and consent. Destination is free text pending an owner-approved supported-country list.

### Hotels and tours
Inquiry type, destination/area, check-in/travel date, check-out, adults, children, conditional child ages, rooms, hotel category/budget, location preference, package-inclusion preference, contact details, optional notes and consent.

## WhatsApp handoff

- Destination: `8801600215951`.
- Message is assembled in the browser and encoded with `encodeURIComponent`.
- Empty optional fields are omitted.
- Customer sees a text preview first.
- Copy fallback and call fallback remain visible.
- Opening WhatsApp is not a submission.
- Customer must manually press Send in WhatsApp.

## Known placeholders and unconfirmed details

- The favicon/brand mark is a temporary geometric mark; final logo was not supplied.
- The official website domain was not supplied; set `NEXT_PUBLIC_SITE_URL` before launch.
- No real office, staff or customer photos were supplied, so no fabricated photos or testimonial cards are included.
- No unverified prices, credentials, licences, supplier partnerships, live schedules or availability are displayed.
- The Privacy and Terms pages are drafts that need owner/legal review.
- The available IVAC zones, supported visa destinations, railway options and service/supplier scope need owner confirmation before launch.

## Architecture

Most pages are React Server Components. `SiteHeader` and `ServiceForm` are Client Components because they need menu state, form state, validation, clipboard access and the WhatsApp handoff. Form data never leaves the browser until the visitor chooses to open WhatsApp and send the message.
