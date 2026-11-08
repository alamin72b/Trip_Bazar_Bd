import Link from "next/link";
import { Icon } from "@/components/icons";
import type { Service } from "@/lib/site";

export function ServiceCard({ service, index }: { service: Service; index: number }) {
  return (
    <Link href={service.slug} className="service-card">
      <div className="service-card-top">
        <span className="service-icon"><Icon name={service.icon} size={25} /></span>
        <span className="service-index">0{index + 1}</span>
      </div>
      <span className="service-eyebrow">{service.eyebrow}</span>
      <h3>{service.title}</h3>
      <p>{service.description}</p>
      <span className="service-card-link">Explore service <Icon name="arrow-up-right" size={17} /></span>
    </Link>
  );
}
