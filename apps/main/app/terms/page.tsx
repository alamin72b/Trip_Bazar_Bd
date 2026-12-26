import type { Metadata } from "next";
import { PageHeading } from "@/components/page-heading";
import { site } from "@/lib/site";
export const metadata: Metadata = { title: "Terms and Service Disclaimers", description: "Draft terms for TRIP BAZAR BD's information and inquiry website." };
export default function TermsPage() {
  return <>
    <PageHeading eyebrow="TERMS · DRAFT" title="A clear start to the conversation." description="These draft terms describe the intended inquiry-only website. They require owner and legal review before publication." compact />
    <section className="section legal-section"><div className="container legal-content"><div className="legal-review-banner"><strong>Owner and legal review required</strong><span>This page is a draft and does not replace legal advice or a customer service agreement.</span></div>
      <h2>1. Website purpose</h2><p>This website provides general service information and allows visitors to prepare an inquiry for TRIP BAZAR BD. It is not an online booking engine, payment service, live inventory system or ticket-issuance platform.</p>
      <h2>2. Inquiry and WhatsApp handoff</h2><p>Submitting a form on this website prepares a message for your review. The inquiry is not sent to TRIP BAZAR BD until you open WhatsApp and manually press Send. Opening WhatsApp alone does not mean that the business has received your inquiry.</p>
      <h2>3. Availability and quotations</h2><p>Airline, railway, hotel and supplier availability and prices may change until the agency checks the request and confirms the quotation and next steps. A quotation should state the date and time checked, its validity, supplier, inclusions, exclusions, official fees, service charges and applicable conditions.</p>
      <h2>4. No confirmed booking</h2><p>Submitting an inquiry or opening WhatsApp does not confirm a booking. No ticket, seat, room, reservation, visa application or payment is confirmed through this website.</p>
      <h2>5. Visa assistance</h2><p>TRIP BAZAR BD provides visa assistance only. The relevant embassy, consulate or authority makes the final visa decision. Visa approval cannot be guaranteed. Requirements may change and should be checked against current official information.</p>
      <h2>6. Third-party services and rules</h2><p>Transport, railway, hotel, visa-centre and other supplier rules are determined by the relevant provider or authority. Baggage, refunds, cancellations, railway quotas, visa requirements, hotel availability and other conditions vary and must be checked against current official or supplier information.</p>
      <h2>7. Accuracy of inquiry details</h2><p>Please check that the details you enter are accurate. Do not include passport numbers, NID numbers, bank information, diagnoses or medical records in the form.</p>
      <h2>8. Contact</h2><p>For questions about these draft terms, contact TRIP BAZAR BD at {site.phoneDisplay} or {site.secondaryPhoneDisplay}.</p>
      <div className="legal-review-note">The owner should confirm service responsibilities, supplier relationships, quotation rules, cancellation handling, complaint handling and legal obligations before publishing final terms.</div>
    </div></section>
  </>;
}
