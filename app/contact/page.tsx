import type { Metadata } from "next";
import Link from "next/link";
import { PageHeading } from "@/components/page-heading";
import { Icon } from "@/components/icons";
import { site } from "@/lib/site";
export const metadata: Metadata = { title: "Contact", description: "Contact TRIP BAZAR BD by phone, WhatsApp or visit the Demra office address." };
export default function ContactPage() {
  const mapUrl = `https://www.google.com/maps?q=${site.coordinates.lat},${site.coordinates.lng}`;
  return <>
    <PageHeading eyebrow="GET IN TOUCH" title="Let’s talk about your travel plan." description="Choose the contact method that works for you. WhatsApp is the primary inquiry channel." />
    <section className="section contact-page-section"><div className="container contact-page-grid">
      <div className="contact-methods">
        <a className="contact-method contact-method-primary" href={`https://wa.me/${site.whatsapp}`} target="_blank" rel="noreferrer"><span className="contact-method-icon"><Icon name="message" size={23} /></span><div><small>PRIMARY CONTACT</small><h3>WhatsApp the team</h3><p>{site.phoneDisplay}</p></div><Icon name="arrow-up-right" size={19} /></a>
        <a className="contact-method" href={`tel:${site.phone}`}><span className="contact-method-icon"><Icon name="phone" size={23} /></span><div><small>CALL THE OFFICE</small><h3>{site.phoneDisplay}</h3><p>Primary contact number</p></div><Icon name="arrow-up-right" size={19} /></a>
        <a className="contact-method" href={`tel:${site.secondaryPhone}`}><span className="contact-method-icon"><Icon name="phone" size={23} /></span><div><small>BACKUP CONTACT</small><h3>{site.secondaryPhoneDisplay}</h3><p>Secondary contact number</p></div><Icon name="arrow-up-right" size={19} /></a>
        <div className="contact-method address-method"><span className="contact-method-icon"><Icon name="pin" size={23} /></span><div><small>BUSINESS ADDRESS</small><h3>Visit our office</h3><p>{site.address}</p><a className="text-link" href={mapUrl} target="_blank" rel="noreferrer">Open directions <Icon name="arrow-up-right" size={15} /></a></div></div>
      </div>
      <div className="contact-aside"><div className="contact-aside-visual"><div className="contact-orbit orbit-a"/><div className="contact-orbit orbit-b"/><span className="contact-pin"><Icon name="pin" size={29}/></span><span className="contact-map-label">KONAPARA<br/><b>DEMRA · DHAKA</b></span></div><span className="eyebrow">A SIMPLE WAY TO START</span><h2>Not sure where to begin?</h2><p>Choose the service that best matches your travel plan. You can review your message before opening WhatsApp.</p><Link className="button button-dark button-wide" href="/#services">Browse services <Icon name="arrow-right" size={16}/></Link><p className="contact-note">Office hours and walk-in availability have not been confirmed. Please contact the team before visiting.</p></div>
    </div></section>
  </>;
}
