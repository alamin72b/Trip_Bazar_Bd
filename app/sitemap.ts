import type { MetadataRoute } from "next";
import { services } from "@/lib/site";

const baseUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

export default function sitemap(): MetadataRoute.Sitemap {
  const pages = ["", "/about", "/contact", "/faq", "/privacy", "/terms", ...services.map((service) => service.slug)];
  return pages.map((path) => ({
    url: `${baseUrl}${path}`,
    lastModified: new Date(),
    changeFrequency: path === "" ? "weekly" : "monthly",
    priority: path === "" ? 1 : path.startsWith("/") && services.some((service) => service.slug === path) ? 0.8 : 0.5,
  }));
}
