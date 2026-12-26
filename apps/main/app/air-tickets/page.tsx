import type { Metadata } from "next";
import { ServicePage } from "@/components/service-page";
import { services } from "@/lib/site";
export const metadata: Metadata = { title: "Air Ticket Assistance", description: "Domestic and international air ticket inquiry assistance from TRIP BAZAR BD." };
export default function Page() { return <ServicePage service={services[0]} />; }
