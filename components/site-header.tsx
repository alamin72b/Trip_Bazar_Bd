"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Icon } from "@/components/icons";
import { navLinks, site } from "@/lib/site";

export function SiteHeader() {
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <>
      <div className="utility-bar">
        <div className="container utility-inner">
          <span><Icon name="pin" size={14} /> Demra, Dhaka · Bangladesh</span>
          <div className="utility-links">
            <a href={`tel:${site.phone}`}><Icon name="phone" size={13} /> {site.phoneDisplay}</a>
            <span className="utility-divider" />
            <span>আপনার ভ্রমণে পাশে আছি</span>
          </div>
        </div>
      </div>
      <header className="site-header">
        <div className="container header-inner">
          <Link href="/" className="brand" aria-label="TRIP BAZAR BD home" onClick={() => setMenuOpen(false)}>
            <span className="brand-mark"><span className="brand-mark-sun" /><span className="brand-mark-route" /></span>
            <span className="brand-copy">
              <strong>TRIP BAZAR <em>BD</em></strong>
              <small>Your Trusted Travel Partner</small>
            </span>
          </Link>
          <nav className="desktop-nav" aria-label="Main navigation">
            {navLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className={pathname === link.href ? "active" : ""}
              >
                {link.label}
              </Link>
            ))}
          </nav>
          <div className="header-actions">
            <a className="header-phone" href={`tel:${site.phone}`} aria-label={`Call ${site.phoneDisplay}`}>
              <Icon name="phone" size={16} /> <span>{site.phoneDisplay}</span>
            </a>
            <a className="button button-dark header-cta" href={`https://wa.me/${site.whatsapp}`} target="_blank" rel="noreferrer">
              <Icon name="message" size={16} /> <span>Talk to us</span>
            </a>
            <button
              className="menu-toggle"
              type="button"
              aria-label={menuOpen ? "Close navigation menu" : "Open navigation menu"}
              aria-expanded={menuOpen}
              onClick={() => setMenuOpen((open) => !open)}
            >
              <Icon name={menuOpen ? "close" : "menu"} size={22} />
            </button>
          </div>
        </div>
        {menuOpen && (
          <nav className="mobile-nav" aria-label="Mobile navigation">
            {navLinks.map((link) => (
              <Link key={link.href} href={link.href} onClick={() => setMenuOpen(false)}>
                {link.label}<Icon name="arrow-up-right" size={16} />
              </Link>
            ))}
            <a className="button button-whatsapp mobile-whatsapp" href={`https://wa.me/${site.whatsapp}`} target="_blank" rel="noreferrer">
              <Icon name="message" size={16} /> Start a WhatsApp inquiry
            </a>
          </nav>
        )}
      </header>
    </>
  );
}
