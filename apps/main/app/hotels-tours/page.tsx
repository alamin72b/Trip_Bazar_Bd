import type { Metadata } from "next";
import { ServicePage } from "@/components/service-page";
import { services } from "@/lib/site";
export const metadata: Metadata = { title: "Hotels and Tour Packages", description: "Ask TRIP BAZAR BD about hotel stays, accommodation and tour packages." };
export default function Page() { return <ServicePage service={services[5]} />; }
