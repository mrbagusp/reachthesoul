import { headers } from "next/headers";
import LandingClient from "./LandingClient";

// Server component: detect country via Vercel's geo header and choose the
// initial language (Indonesia → id, otherwise → en). The client still has a
// manual EN/ID toggle, and remembers the viewer's choice.
export default async function Page() {
  let country = "";
  try {
    const h = await headers();
    country = (h.get("x-vercel-ip-country") ?? "").toUpperCase();
  } catch {
    country = "";
  }
  const initialLang: "en" | "id" = country === "ID" ? "id" : "en";
  return <LandingClient initialLang={initialLang} />;
}
