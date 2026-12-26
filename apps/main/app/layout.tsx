import type { Metadata, Viewport } from "next";
import "./globals.css";
import type { ReactNode } from "react";
import { SiteShell } from "@/components/site-shell";
import { site } from "@/lib/site";

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"),
  title: {
    default: "TRIP BAZAR BD | Your Journey Starts with a Conversation",
    template: "%s | TRIP BAZAR BD",
  },
  description: site.description,
  applicationName: site.name,
  openGraph: {
    type: "website",
    locale: "en_BD",
    siteName: site.name,
    title: "TRIP BAZAR BD — Your Trusted Travel Partner",
    description: site.description,
  },
  twitter: {
    card: "summary_large_image",
    title: "TRIP BAZAR BD — Your Trusted Travel Partner",
    description: site.description,
  },
  robots: { index: true, follow: true },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#0A2540",
};

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <html lang="en">
    <body>
      <SiteShell>{children}</SiteShell>
    </body>
    </html>
  );
}
