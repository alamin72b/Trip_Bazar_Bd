import type { Metadata } from "next";
import { ServicePage } from "@/components/service-page";
import { services } from "@/lib/site";
export const metadata: Metadata = { title: "Global Visa Assistance", description: "Start a global visa assistance inquiry with TRIP BAZAR BD." };
export default function Page() { return <ServicePage service={services[4]} />; }
