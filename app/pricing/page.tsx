import type { Metadata } from "next";
import { headers } from "next/headers";
import PricingClient from "../PricingClient";

export const metadata: Metadata = {
  title: "Pricing — RTS Chat & RTS CRM | ReachTheSoul",
  description: "Simple, transparent pricing. Start free with RTS Chat, upgrade to RTS CRM for full pastoral care. No contracts, cancel anytime.",
  alternates: { canonical: "https://reachthesoul.org/pricing" },
};

export default async function PricingPage() {
  let country = "";
  try {
    const h = await headers();
    country = (h.get("x-vercel-ip-country") ?? "").toUpperCase();
  } catch {
    country = "";
  }
  const initialLang: "en" | "id" = country === "ID" ? "id" : "en";
  return <PricingClient initialLang={initialLang} />;
}
