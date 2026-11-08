import type { Metadata } from "next";
import { ServicePage } from "@/components/service-page";
import { services } from "@/lib/site";
export const metadata: Metadata = { title: "Indian Train Ticket Assistance", description: "Start an Indian railway and IRCTC inquiry with TRIP BAZAR BD." };
export default function Page() { return <ServicePage service={services[1]} />; }
