import type { Metadata } from "next";
import Link from "next/link";
import { PageHeading } from "@/components/page-heading";
import { Icon } from "@/components/icons";
import { services } from "@/lib/site";
export const metadata: Metadata = { title: "About TRIP BAZAR BD", description: "Learn about TRIP BAZAR BD and its human-assisted travel inquiry model." };
export default function AboutPage() {
  return <>
    <PageHeading eyebrow="ABOUT TRIP BAZAR BD" title="Travel support, built around people." description="A single point of contact for travel-related questions, coordination and next steps." />
    <section className="section content-section"><div className="container content-two-col">
      <div className="content-main"><span className="eyebrow">OUR APPROACH</span><h2>Start with a conversation. Move forward with clarity.</h2><p>TRIP BAZAR BD is a Bangladesh-based travel agency offering assistance across air ticket inquiries, Indian and Saudi train journeys, visa guidance, hotels and travel packages.</p><p>We want customers to understand the service, share the basic details needed for an initial inquiry and speak directly with a representative. The team then checks current supplier information and explains the next steps.</p><p>We do not present this website as an instant booking platform. An inquiry is not a reservation, ticket issuance, payment or visa application.</p><Link href="/#services" className="button button-dark">Explore our services <Icon name="arrow-right" size={16} /></Link></div>
      <div className="content-side-card"><div className="side-card-mark"><Icon name="compass" size={25} /></div><span className="eyebrow">OUR COMMITMENT</span><h3>Clear information. Human guidance.</h3><ul><li><Icon name="check" size={16} /> Explain what details are needed</li><li><Icon name="check" size={16} /> Keep the first inquiry non-sensitive</li><li><Icon name="check" size={16} /> Review current availability manually</li><li><Icon name="check" size={16} /> Share quotation details transparently</li></ul><p className="side-card-foot">We do not claim to own airlines, railway inventory, visa centres or hotel inventory.</p></div>
    </div></section>
    <section className="section about-services"><div className="container"><div className="section-heading"><span className="eyebrow">ONE POINT OF CONTACT</span><h2>Six areas of travel assistance</h2></div><div className="about-service-chips">{services.map((service) => <Link href={service.slug} key={service.id}><Icon name={service.icon} size={18} />{service.shortName}<Icon name="arrow-up-right" size={14} /></Link>)}</div></div></section>
    <section className="disclaimer-strip"><div className="container"><Icon name="info" size={19} /><p>Service scope, supplier processes and supported destinations may vary. Ask the team to confirm what can be assisted with for your request.</p></div></section>
  </>;
}
