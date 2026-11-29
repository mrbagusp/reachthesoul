import type { Metadata } from "next";
import PricingClient from "../../PricingClient";

export const metadata: Metadata = {
  title: "Pricing — RTS Chat & RTS CRM | ReachTheSoul",
  description: "Simple, transparent pricing. Start free with RTS Chat, upgrade to RTS CRM for full pastoral care. No contracts, cancel anytime.",
  alternates: { canonical: "https://reachthesoul.org/en/pricing", languages: { "en": "/en/pricing", "id": "/id/pricing" } },
};

export default function EnPricing() {
  return <PricingClient lang="en" />;
}
