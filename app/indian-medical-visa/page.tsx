import type { Metadata } from "next";
import { ServicePage } from "@/components/service-page";
import { services } from "@/lib/site";
export const metadata: Metadata = { title: "Indian Medical Visa Assistance", description: "Get initial guidance for Indian medical visa and related travel coordination." };
export default function Page() { return <ServicePage service={services[3]} />; }
