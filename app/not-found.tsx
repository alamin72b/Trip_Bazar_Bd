import Link from "next/link";
import { Icon } from "@/components/icons";
export default function NotFound() {
  return <section className="not-found-section"><div className="container not-found-card"><span className="not-found-code">404</span><h1>We couldn’t find that page.</h1><p>The page may have moved, or the address may be incorrect.</p><Link className="button button-dark" href="/">Back to homepage <Icon name="arrow-right" size={16}/></Link></div></section>;
}
