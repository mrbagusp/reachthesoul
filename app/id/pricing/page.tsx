import type { Metadata } from "next";
import PricingClient from "../../PricingClient";

export const metadata: Metadata = {
  title: "Harga — RTS Chat & RTS CRM | ReachTheSoul",
  description: "Harga sederhana & transparan. Mulai gratis dengan RTS Chat, upgrade ke RTS CRM untuk CRM pastoral penuh. Tanpa kontrak, berhenti kapan saja.",
  alternates: { canonical: "https://reachthesoul.org/id/pricing", languages: { "en": "/en/pricing", "id": "/id/pricing" } },
};

export default function IdPricing() {
  return <PricingClient lang="id" />;
}
