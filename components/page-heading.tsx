import Link from "next/link";

type Props = { eyebrow?: string; title: string; description?: string; compact?: boolean };

export function PageHeading({ eyebrow, title, description, compact = false }: Props) {
  return (
    <section className={`page-heading ${compact ? "page-heading-compact" : ""}`}>
      <div className="container">
        <div className="breadcrumbs"><Link href="/">Home</Link><span>/</span><span>{title}</span></div>
        {eyebrow && <span className="eyebrow">{eyebrow}</span>}
        <h1>{title}</h1>
        {description && <p className="page-heading-description">{description}</p>}
      </div>
    </section>
  );
}
