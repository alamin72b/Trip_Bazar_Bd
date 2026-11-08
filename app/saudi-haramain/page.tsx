import type { Metadata } from "next";
import { ServicePage } from "@/components/service-page";
import { services } from "@/lib/site";
export const metadata: Metadata = { title: "Saudi Haramain Train Assistance", description: "Ask about Haramain High-Speed Railway journeys between Makkah, Madinah and Jeddah." };
export default function Page() { return <ServicePage service={services[2]} />; }
