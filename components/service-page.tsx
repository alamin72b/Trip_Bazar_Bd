import Link from "next/link";
import { Icon } from "@/components/icons";
import { ServiceForm } from "@/components/service-form";
import { site, type Service } from "@/lib/site";

export function ServicePage({ service }: { service: Service }) {
  return (
    <>
      <section className="service-intro-band">
        <div className="container service-breadcrumb"><Link href="/">Home</Link><span>/</span><Link href="/#services">Services</Link><span>/</span><span>{service.shortName}</span></div>
        <div className="container service-layout">
          <div className="service-copy">
            <span className="eyebrow">{service.eyebrow}</span>
            <div className="service-title-icon"><span className="service-icon service-icon-large"><Icon name={service.icon} size={28} /></span><span>PERSONAL TRAVEL ASSISTANCE</span></div>
            <h1>{service.title}</h1>
            <p className="service-lead">{service.description}</p>
            <div className="service-mini-points">
              <div><Icon name="message" size={17} /><span>Human guidance</span></div>
              <div><Icon name="shield" size={17} /><span>No sensitive uploads</span></div>
              <div><Icon name="check" size={17} /><span>Clear next steps</span></div>
            </div>
            <div className="service-info-card">
              <span className="info-card-icon"><Icon name="info" size={18} /></span>
              <div><strong>How this inquiry works</strong><p>{service.intro}</p></div>
            </div>
            <div className="service-bullet-block">
              <h2>What we can help you coordinate</h2>
              <ul>{service.bullets.map((item) => <li key={item}><Icon name="check" size={16} />{item}</li>)}</ul>
            </div>
            <div className="service-audience"><span className="audience-mark"><Icon name="users" size={18} /></span><div><strong>Who this is useful for</strong><p>{service.audience}</p></div></div>
            <div className="service-disclaimer"><Icon name="shield" size={18} /><p>{service.notice}</p></div>
          </div>
          <div className="service-form-column" id="inquiry-form">
            <ServiceForm service={service} />
          </div>
        </div>
      </section>
      <section className="section service-faq-section">
        <div className="container service-faq-layout">
          <div><span className="eyebrow">A few useful answers</span><h2>Before you send your inquiry</h2><p>Our team checks each request manually. The website does not confirm a ticket, room, fare or visa.</p><a className="text-link" href={`https://wa.me/${site.whatsapp}`} target="_blank" rel="noreferrer">Ask the team directly <Icon name="arrow-up-right" size={16} /></a></div>
          <div className="faq-list">
            {service.faqs.map((faq) => <details className="faq-item" key={faq.question}><summary>{faq.question}<Icon name="chevron-down" size={18} /></summary><p>{faq.answer}</p></details>)}
          </div>
        </div>
      </section>
      <section className="disclaimer-strip"><div className="container"><Icon name="info" size={19} /><p><strong>Important:</strong> Submitting an inquiry or opening WhatsApp does not confirm a booking. Prices and availability may change until manually checked.</p></div></section>
    </>
  );
}
