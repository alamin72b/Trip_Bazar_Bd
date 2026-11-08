import type { Metadata } from "next";
import Link from "next/link";
import { PageHeading } from "@/components/page-heading";
import { Icon } from "@/components/icons";
import { homeFaqs, services } from "@/lib/site";
export const metadata: Metadata = { title: "Frequently Asked Questions", description: "Answers about inquiries, WhatsApp handoff, service availability and privacy." };
export default function FaqPage() {
  return <>
    <PageHeading eyebrow="HELP CENTRE" title="Frequently asked questions" description="Understand how the inquiry process works before you share your travel details." />
    <section className="section faq-page-section"><div className="container faq-page-layout"><aside className="faq-sidebar"><span className="eyebrow">QUICK HELP</span><h2>Still have a question?</h2><p>Choose a service page for its specific questions, or contact the team directly.</p><Link href="/contact" className="button button-dark button-wide">Contact us <Icon name="arrow-right" size={16}/></Link></aside><div className="faq-content"><h2>How inquiries work</h2><div className="faq-list">{homeFaqs.map((faq) => <details className="faq-item" key={faq.question}><summary>{faq.question}<Icon name="chevron-down" size={18}/></summary><p>{faq.answer}</p></details>)}</div><h2 className="faq-services-title">Service-specific questions</h2>{services.map((service) => <div className="faq-service-block" key={service.id}><h3><Link href={service.slug}>{service.shortName}<Icon name="arrow-up-right" size={15}/></Link></h3><div className="faq-list">{service.faqs.map((faq) => <details className="faq-item" key={faq.question}><summary>{faq.question}<Icon name="chevron-down" size={18}/></summary><p>{faq.answer}</p></details>)}</div></div>)}</div></div></section>
  </>;
}
