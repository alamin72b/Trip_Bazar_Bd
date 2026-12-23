
"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Icon } from "@/components/icons";
import { navLinks, site } from "@/lib/site";

type Customer = {
  id: string;
  fullName: string;
  email: string;
  phone: string;
};

export function SiteHeader() {
  const pathname = usePathname();
  const router = useRouter();

  const [menuOpen, setMenuOpen] = useState(false);
  const [customer, setCustomer] = useState<Customer | null>(null);
  const [authChecked, setAuthChecked] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  useEffect(() => {
    let active = true;

    async function checkAuthentication() {
      setAuthChecked(false);

      try {
        const response = await fetch("/api/auth/me", {
          cache: "no-store",
        });

        const result = await response.json();

        if (active) {
          setCustomer(
            response.ok && result.success ? result.customer : null
          );
        }
      } catch {
        if (active) {
          setCustomer(null);
        }
      } finally {
        if (active) {
          setAuthChecked(true);
        }
      }
    }

    checkAuthentication();

    return () => {
      active = false;
    };
  }, [pathname]);

  async function handleLogout() {
    setLoggingOut(true);

    try {
      const response = await fetch("/api/auth/logout", {
        method: "POST",
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        alert(result.message || "Logout failed. Please try again.");
        return;
      }

      setCustomer(null);
      setMenuOpen(false);
      router.push("/");
      router.refresh();
    } catch {
      alert("Unable to connect. Please try again.");
    } finally {
      setLoggingOut(false);
    }
  }

  return (
    <>
      <div className="utility-bar">
        <div className="container utility-inner">
          <span><Icon name="pin" size={14} /> Demra, Dhaka · Bangladesh</span>
          <div className="utility-links">
            <a href={`tel:${site.phone}`}>
              <Icon name="phone" size={13} /> {site.phoneDisplay}
            </a>
            <span className="utility-divider" />
            <span>আপনার ভ্রমণে পাশে আছি</span>
          </div>
        </div>
      </div>

      <header className="site-header">
        <div className="container header-inner">
          <Link
            href="/"
            className="brand"
            aria-label="TRIP BAZAR BD home"
            onClick={() => setMenuOpen(false)}
          >
            <span className="brand-mark">
              <span className="brand-mark-sun" />
              <span className="brand-mark-route" />
            </span>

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
            <a
              className="header-phone"
              href={`tel:${site.phone}`}
              aria-label={`Call ${site.phoneDisplay}`}
            >
              <Icon name="phone" size={16} />
              <span>{site.phoneDisplay}</span>
            </a>

            {authChecked && (
              customer ? (
                <>
                  <Link
                    href="/dashboard"
                    className="account-link"
                  >
                    My Dashboard
                  </Link>

                  <button
                    type="button"
                    className="account-logout"
                    onClick={handleLogout}
                    disabled={loggingOut}
                  >
                    {loggingOut ? "Logging out..." : "Log out"}
                  </button>
                </>
              ) : (
                <>
                  <Link href="/login" className="account-link">
                    Log in
                  </Link>

                  <Link
                    href="/register"
                    className="account-register"
                  >
                    Register
                  </Link>
                </>
              )
            )}

            <a
              className="button button-dark header-cta"
              href={`https://wa.me/${site.whatsapp}`}
              target="_blank"
              rel="noreferrer"
            >
              <Icon name="message" size={16} />
              <span>Talk to us</span>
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
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setMenuOpen(false)}
              >
                {link.label}
                <Icon name="arrow-up-right" size={16} />
              </Link>
            ))}

            {authChecked && (
              customer ? (
                <>
                  <Link
                    href="/dashboard"
                    onClick={() => setMenuOpen(false)}
                  >
                    My Dashboard
                    <Icon name="arrow-up-right" size={16} />
                  </Link>

                  <button
                    type="button"
                    className="mobile-account-logout"
                    onClick={handleLogout}
                    disabled={loggingOut}
                  >
                    {loggingOut ? "Logging out..." : "Log out"}
                  </button>
                </>
              ) : (
                <>
                  <Link
                    href="/login"
                    onClick={() => setMenuOpen(false)}
                  >
                    Log in
                    <Icon name="arrow-up-right" size={16} />
                  </Link>

                  <Link
                    href="/register"
                    onClick={() => setMenuOpen(false)}
                  >
                    Register
                    <Icon name="arrow-up-right" size={16} />
                  </Link>
                </>
              )
            )}

            <a
              className="button button-whatsapp mobile-whatsapp"
              href={`https://wa.me/${site.whatsapp}`}
              target="_blank"
              rel="noreferrer"
            >
              <Icon name="message" size={16} />
              Start a WhatsApp inquiry
            </a>
          </nav>
        )}
      </header>
    </>
  );
}
