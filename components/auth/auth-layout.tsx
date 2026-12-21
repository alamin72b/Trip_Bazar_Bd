
import Link from "next/link";
import type { ReactNode } from "react";

type AuthLayoutProps = {
  children: ReactNode;
};

export function AuthLayout({ children }: AuthLayoutProps) {
  return (
    <div className="auth-layout">
      <header className="auth-header">
        <Link
          href="/"
          className="brand"
          aria-label="TRIP BAZAR BD home"
        >
          <span className="brand-mark">
            <span className="brand-mark-sun" />
            <span className="brand-mark-route" />
          </span>

          <span className="brand-copy">
            <strong>
              TRIP BAZAR <em>BD</em>
            </strong>
            <small>Your Trusted Travel Partner</small>
          </span>
        </Link>

        <Link href="/" className="auth-home-link">
          Back to website
        </Link>
      </header>

      <main className="auth-main">
        {children}
      </main>
    </div>
  );
}
