import { headers } from "next/headers";
import { redirect } from "next/navigation";

// /pricing → redirect to /en/pricing or /id/pricing based on IP (keeps old links working).
export default async function PricingRedirect() {
  let country = "";
  try {
    const h = await headers();
    country = (h.get("x-vercel-ip-country") ?? "").toUpperCase();
  } catch {
    country = "";
  }
  redirect(country === "ID" ? "/id/pricing" : "/en/pricing");
}
