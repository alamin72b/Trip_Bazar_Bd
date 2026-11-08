import Link from "next/link";
import { footerLinks, site } from "@/lib/site";
import { Icon } from "@/components/icons";

export function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="container footer-main">
        <div className="footer-brand-col">
          <Link href="/" className="brand footer-brand">
            <span className="brand-mark"><span className="brand-mark-sun" /><span className="brand-mark-route" /></span>
            <span className="brand-copy"><strong>TRIP BAZAR <em>BD</em></strong><small>Your Trusted Travel Partner</small></span>
          </Link>
          <p>One helpful point of contact for travel assistance. Start with a conversation and let our team guide the next step.</p>
          <div className="footer-socials">
            <a href={site.facebook} target="_blank" rel="noreferrer" aria-label="Facebook"><span>f</span></a>
            <a href={site.youtube} target="_blank" rel="noreferrer" aria-label="YouTube"><span>▶</span></a>
          </div>
        </div>
        <div className="footer-col">
          <h3>Our services</h3>
          {footerLinks.map((item) => <Link key={item.href} href={item.href}>{item.label}</Link>)}
        </div>
        <div className="footer-col">
          <h3>Explore</h3>
          <Link href="/about">About us</Link>
          <Link href="/contact">Contact</Link>
          <Link href="/faq">Frequently asked questions</Link>
          <Link href="/privacy">Privacy notice</Link>
          <Link href="/terms">Terms & disclaimers</Link>
        </div>
        <div className="footer-col footer-contact">
          <h3>Get in touch</h3>
          <a href={`tel:${site.phone}`}><Icon name="phone" size={16} /> {site.phoneDisplay}</a>
          <a href={`tel:${site.secondaryPhone}`}><Icon name="phone" size={16} /> {site.secondaryPhoneDisplay}</a>
          <p><Icon name="pin" size={16} /> {site.address}</p>
          <a className="footer-wa" href={`https://wa.me/${site.whatsapp}`} target="_blank" rel="noreferrer"><Icon name="message" size={16} /> WhatsApp the team</a>
        </div>
      </div>
      <div className="footer-bottom">
        <div className="container footer-bottom-inner">
          <span>© {new Date().getFullYear()} TRIP BAZAR BD. All rights reserved.</span>
          <span className="footer-note">An inquiry is not a confirmed booking.</span>
        </div>
      </div>
    </footer>
  );
}
