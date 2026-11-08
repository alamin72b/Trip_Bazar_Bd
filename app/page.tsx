import Link from "next/link";
import { Icon } from "@/components/icons";
import { ServiceCard } from "@/components/service-card";
import { homeFaqs, services, site } from "@/lib/site";

const steps = [
  { number: "01", title: "Choose a service", detail: "Find the travel support that matches your plan." },
  { number: "02", title: "Share basic details", detail: "Complete a short form with only the information needed." },
  { number: "03", title: "Review your message", detail: "Check every detail before continuing to WhatsApp." },
  { number: "04", title: "Send it in WhatsApp", detail: "Press Send in WhatsApp so our team receives your inquiry." },
  { number: "05", title: "Get a human response", detail: "Our team checks your request and replies with next steps." },
];

export default function HomePage() {
  return (
    <>
      <section className="hero-section">
        <div className="hero-glow hero-glow-one" /><div className="hero-glow hero-glow-two" />
        <div className="container hero-grid">
          <div className="hero-copy">
            <span className="eyebrow">YOUR TRUSTED TRAVEL PARTNER</span>
            <h1>Your Journey Starts with a <span>Conversation.</span></h1>
            <p>Flights, Indian and Saudi train tickets, visa assistance, hotels and travel packages — with personal guidance from TRIP BAZAR BD.</p>
            <div className="hero-actions">
              <a className="button button-whatsapp button-large" href={`https://wa.me/${site.whatsapp}`} target="_blank" rel="noreferrer"><Icon name="message" size={18} /> Enquire on WhatsApp <Icon name="arrow-up-right" size={16} /></a>
              <Link className="button button-outline button-large" href="#services">Explore services <Icon name="arrow-right" size={17} /></Link>
            </div>
            <div className="hero-reassurance"><Icon name="shield" size={17} /><span>No account · No online payment · Talk to a real person</span></div>
            <p className="hero-bangla">ভ্রমণের পরিকল্পনা থেকে পরবর্তী পদক্ষেপ—আমরা আছি আপনার পাশে।</p>
          </div>
          <div className="hero-visual" aria-label="Illustration of a travel itinerary connecting destinations" role="img">
            <div className="hero-visual-glow" />
            <div className="route-art route-art-back"><span className="route-dot dot-one" /><span className="route-dot dot-two" /><span className="route-dot dot-three" /></div>
            <div className="route-ticket ticket-one"><div className="ticket-icon"><Icon name="plane" size={22} /></div><div><strong>Flight assistance</strong><small>Domestic & international</small></div><span className="ticket-arrow"><Icon name="arrow-up-right" size={15} /></span></div>
            <div className="route-ticket ticket-two"><div className="ticket-icon ticket-cyan"><Icon name="train" size={22} /></div><div><strong>Rail journeys</strong><small>India & Saudi Arabia</small></div><span className="ticket-arrow"><Icon name="arrow-up-right" size={15} /></span></div>
            <div className="route-ticket ticket-three"><div className="ticket-icon ticket-orange"><Icon name="globe" size={22} /></div><div><strong>Visa & travel support</strong><small>Guidance along the way</small></div><span className="ticket-arrow"><Icon name="arrow-up-right" size={15} /></span></div>
            <div className="destination-stamp"><span>TRAVEL</span><strong>YOUR<br />WAY</strong><small>BD · WORLD</small></div>
            <div className="visual-caption"><span className="caption-pulse" /> One conversation. Clear next steps.</div>
          </div>
        </div>
        <div className="hero-bottom-line"><div className="container hero-bottom-inner"><span>Travel assistance, made more personal</span><span className="hero-bottom-detail"><Icon name="pin" size={14} /> Based in Demra, Dhaka, Bangladesh</span></div></div>
      </section>

      <section className="section services-section" id="services">
        <div className="container">
          <div className="section-heading section-heading-split">
            <div><span className="eyebrow">HOW CAN WE HELP?</span><h2>One contact for your<br /><span>travel needs.</span></h2></div>
            <p>Explore the service you need. Each service has its own short inquiry form, so you can share the right details from the beginning.</p>
          </div>
          <div className="services-grid">{services.map((service, index) => <ServiceCard key={service.id} service={service} index={index} />)}</div>
        </div>
      </section>

      <section className="section process-section">
        <div className="container process-wrap">
          <div className="process-heading"><span className="eyebrow eyebrow-light">A SIMPLE WAY TO START</span><h2>From your first question<br />to a clear next step.</h2><p>We keep the first step simple. You tell us what you need, and our team takes the conversation from there.</p><Link href="/contact" className="button button-light">Contact the team <Icon name="arrow-right" size={16} /></Link></div>
          <div className="process-steps">{steps.map((step, index) => <div className="process-step" key={step.number}><span className="process-number">{step.number}</span><div><h3>{step.title}</h3><p>{step.detail}</p></div>{index < steps.length - 1 && <span className="process-line" />}</div>)}</div>
        </div>
      </section>

      <section className="section trust-section">
        <div className="container trust-grid">
          <div className="trust-main"><span className="eyebrow">A MORE HUMAN APPROACH</span><h2>Travel plans can be complicated. Getting help shouldn’t be.</h2><p>Whether you are planning a family trip, arranging medical travel or coordinating a journey across borders, start with the details you already know. Our team can guide you through what needs to be checked next.</p><Link href="/about" className="text-link">Get to know TRIP BAZAR BD <Icon name="arrow-up-right" size={17} /></Link></div>
          <div className="trust-points">
            <div className="trust-point"><span><Icon name="message" size={21} /></span><div><strong>Direct human conversation</strong><p>Your inquiry goes to WhatsApp after you choose to send it.</p></div></div>
            <div className="trust-point"><span><Icon name="shield" size={21} /></span><div><strong>Only basic inquiry details</strong><p>No passport, NID or medical document uploads on the website.</p></div></div>
            <div className="trust-point"><span><Icon name="check" size={21} /></span><div><strong>Clear, manual checking</strong><p>Prices and availability are checked before the team gives a quotation.</p></div></div>
          </div>
        </div>
      </section>

      <section className="section faq-preview-section">
        <div className="container faq-preview-grid">
          <div><span className="eyebrow">GOOD TO KNOW</span><h2>Questions before<br />you get started?</h2><p>Here are a few things customers often want to know about our inquiry process.</p><Link href="/faq" className="text-link">View all FAQs <Icon name="arrow-up-right" size={17} /></Link></div>
          <div className="faq-list">{homeFaqs.slice(0, 3).map((faq) => <details className="faq-item" key={faq.question}><summary>{faq.question}<Icon name="chevron-down" size={18} /></summary><p>{faq.answer}</p></details>)}</div>
        </div>
      </section>

      <section className="contact-cta-section">
        <div className="container contact-cta-inner"><div><span className="eyebrow eyebrow-light">LET’S PLAN YOUR NEXT STEP</span><h2>Not sure which service you need?</h2><p>Tell us a little about your travel plan. We will help you find the right starting point.</p></div><div className="contact-cta-actions"><a className="button button-light button-large" href={`https://wa.me/${site.whatsapp}`} target="_blank" rel="noreferrer"><Icon name="message" size={17} /> Chat on WhatsApp <Icon name="arrow-up-right" size={15} /></a><a className="cta-phone" href={`tel:${site.phone}`}><Icon name="phone" size={16} /> {site.phoneDisplay}</a></div></div>
      </section>
    </>
  );
}
