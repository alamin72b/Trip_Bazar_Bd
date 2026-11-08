# TRIP BAZAR BD — Next.js Website

A responsive, WhatsApp-first travel inquiry website built with **Next.js App Router, React and TypeScript**. The project is structured as a real Next.js application rather than a single static HTML file.

## 1. Product model

This is an **inquiry and service-information website**, not an online travel agency checkout or booking engine.

The customer journey is:

1. Explore one of the six services.
2. Complete its service-specific inquiry form.
3. Agree to the inquiry consent statement.
4. Review the exact WhatsApp message generated from the form.
5. Edit or copy the message, or continue to WhatsApp.
6. Manually press **Send** inside WhatsApp.
7. A TRIP BAZAR BD representative reviews the request and manually checks the relevant supplier or process.

Opening WhatsApp is not treated as a submitted inquiry. The website never displays a false "inquiry received" confirmation.

## 2. Technology

- Next.js **16.4.5** (App Router)
- React **19.3.1**
- TypeScript with strict mode
- Server Components for page content and shared layouts
- Client Components only where browser interaction is needed (navigation and inquiry forms)
- Custom responsive CSS using the approved brand tokens
- No UI component framework or icon dependency; the small icon set is local SVG

The package versions are pinned in `package.json`. Next.js 16 requires Node.js 20.9 or newer; Node.js 22 LTS is recommended.

## 3. Run locally

Install Node.js 22 LTS and npm, then:

```bash
# 1. Extract this ZIP and open the project folder
cd trip-bazar-bd-nextjs

# 2. Install dependencies
npm install

# 3. Start the development server
npm run dev
```

Open **http://localhost:3000**.

Production check:

```bash
npm run typecheck
npm run lint
npm run build
npm run start
```

## 4. Routes

| Route | Page |
|---|---|
| `/` | Homepage |
| `/air-tickets` | Domestic and international air ticket inquiries |
| `/indian-train-tickets` | Indian railway / IRCTC inquiries |
| `/saudi-haramain` | Saudi Haramain train inquiries |
| `/indian-medical-visa` | Indian medical visa assistance |
| `/visa-assistance` | Global visa assistance |
| `/hotels-tours` | Hotel and tour inquiries |
| `/about` | About the business |
| `/contact` | Contact details and directions |
| `/faq` | General and service FAQs |
| `/privacy` | Draft privacy notice |
| `/terms` | Draft terms and service disclaimers |

Next.js also generates `/sitemap.xml` and `/robots.txt`.

## 5. Main structure

```text
app/
  layout.tsx                 Root layout, metadata and shared shell
  page.tsx                   Homepage
  globals.css                Responsive design system and component styles
  air-tickets/page.tsx       Air service route
  indian-train-tickets/      Indian railway route
  saudi-haramain/            Haramain route
  indian-medical-visa/       Medical visa route
  visa-assistance/           Global visa route
  hotels-tours/              Hotel and tour route
  about/ contact/ faq/ privacy/ terms/
  sitemap.ts                 Sitemap metadata route
  robots.ts                  Robots metadata route
components/
  site-header.tsx            Responsive navigation
  site-footer.tsx            Contact and footer navigation
  service-card.tsx           Reusable service card
  service-page.tsx           Shared service-page composition
  service-form.tsx           Six service-specific inquiry flows
  page-heading.tsx           Shared content-page heading
  icons.tsx                  Local SVG icon set
lib/
  site.ts                    Business details, service content and FAQs
public/
  favicon.svg                Temporary brand mark until logo supplied
```

## 6. Form and privacy behaviour

- Every service has a different field set.
- Return fields are conditional.
- Air and hotel child-age controls appear only when children are added.
- Passenger, applicant and room counts are validated.
- Dates and origin/destination values are checked where applicable.
- Validation errors appear beside their fields.
- Consent is required before the message preview.
- Optional blank fields are omitted from the WhatsApp message.
- Message text is URL-encoded with `encodeURIComponent`.
- Copy-to-clipboard is a fallback; the text remains selectable if clipboard access is unavailable.
- The primary WhatsApp line is configured in `lib/site.ts`.
- Phone-call fallback uses the primary business number.
- Form values remain in React component memory only.

The application contains no API routes, server actions, database, authentication, hidden lead collection, analytics, webhook, spreadsheet integration, localStorage/sessionStorage write, online payment, booking engine or document upload.

## 7. Brand and content

Brand colours:

| Token | Value | Use |
|---|---|---|
| Primary navy | `#0A2540` | Main brand, navigation and headings |
| Cyan | `#00A8E8` | Highlights, links and focus states |
| Warm accent | `#FF6B35` | Small emphasis and notices |
| Background | `#F8FAFC` | Main page background |
| Card surface | `#FFFFFF` | Forms and cards |
| WhatsApp green | `#168A54` | WhatsApp actions only |

English is the main interface language with a short Bangla reassurance line. The font stack uses Inter and Hind Siliguri with local system fallbacks; the Bengali appearance depends on available browser/device fonts.

## 8. Owner decisions before launch

The code uses safe inquiry fields and does not turn unverified items into public claims. Confirm the following before production:

- Actual logo, office photographs and staff photographs.
- Office hours and walk-in availability.
- Which person/team monitors each phone line.
- Exact supported visa countries and categories.
- Current IRCTC supplier process, coach classes and quota support.
- Current Haramain service/station details and supplier process.
- IVAC/mission-zone support and the medical invitation coordination process.
- Which services are direct, partner-assisted or referral-based.
- Verified licences, memberships and other credentials before displaying any badge.
- Approved customer reviews and permission to publish them.
- Legal review and approval of Privacy and Terms pages.
- Real production domain and canonical URL.

The business address, contact numbers, social URLs and brand colours are taken from the supplied project brief.

## 9. Deployment domain

Set `NEXT_PUBLIC_SITE_URL` to the real production origin when deploying. It is used by metadata, the sitemap and robots route.

```bash
NEXT_PUBLIC_SITE_URL=https://your-approved-domain.example
```

Do not launch with the example value. The official website domain was not supplied in the project brief.

## 10. Helpful official references

- Next.js App Router: https://nextjs.org/docs/app
- Next.js installation: https://nextjs.org/docs/app/getting-started/installation
- Next.js Server and Client Components: https://nextjs.org/docs/app/getting-started/server-and-client-components
- Next.js forms: https://nextjs.org/docs/app/guides/forms

This project deliberately uses the App Router's server/client separation without adding a backend that the MVP does not need.
