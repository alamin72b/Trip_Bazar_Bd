import type { Metadata } from "next";
import { PageHeading } from "@/components/page-heading";
import { site } from "@/lib/site";
export const metadata: Metadata = { title: "Privacy Notice", description: "How the TRIP BAZAR BD website handles initial inquiry information." };
export default function PrivacyPage() {
  return <>
    <PageHeading eyebrow="PRIVACY NOTICE · DRAFT" title="Your information, handled with care." description="This draft describes the current website inquiry flow. It must be reviewed against the agency's actual operating practices and current Bangladesh law before launch." compact />
    <section className="section legal-section"><div className="container legal-content"><div className="legal-review-banner"><strong>Owner review required</strong><span>This is a plain-language draft, not legal advice or a statement that the agency has completed a legal compliance review.</span></div>
      <h2>1. Information entered on this website</h2><p>When you complete a service inquiry form, you may enter basic details such as your name, mobile number, travel dates, route, passenger counts, destination, hotel preferences or the type of assistance requested.</p>
      <h2>2. Where the form information is processed</h2><p>The current website design uses the information entered in the form in your browser to prepare a WhatsApp message. The form does not submit the details to a TRIP BAZAR BD server, database, CRM, spreadsheet or webhook. The website does not save form data in browser storage.</p><p>Information is shared with TRIP BAZAR BD only when you choose to continue to WhatsApp and manually press Send in WhatsApp. WhatsApp is operated by a separate provider and its own privacy terms apply.</p>
      <h2>3. Consent and your choice</h2><p>The inquiry form asks you to agree before preparing the message. You can leave the page without sending the message. Opening WhatsApp does not mean the inquiry has been submitted.</p>
      <h2>4. Sensitive information</h2><p>Do not enter passport numbers, NID numbers, bank or payment details, diagnoses, medical history, prescriptions or other sensitive information in the form or its notes field. The website does not provide document uploads. If further information is required, a representative should explain what is needed and discuss an appropriate handover method.</p>
      <h2>5. Contact and questions</h2><p>For questions about an inquiry or this notice, contact TRIP BAZAR BD at {site.phoneDisplay} or {site.secondaryPhoneDisplay}.</p>
      <h2>6. Changes to this notice</h2><p>This notice may be updated when the website or the agency's actual data-handling practices change. The final published version should identify its effective date and the person or business responsible for handling privacy questions.</p>
      <div className="legal-review-note">Before launch, the owner should confirm the exact data flow, staff access, WhatsApp handling procedure, retention practices after messages arrive, and applicable legal wording with a qualified reviewer.</div>
    </div></section>
  </>;
}
