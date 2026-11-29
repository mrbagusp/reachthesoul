import { headers } from "next/headers";
import { redirect } from "next/navigation";

// Root → redirect to /en or /id based on Vercel's geo header (Indonesia → id).
export default async function Page() {
  let country = "";
  try {
    const h = await headers();
    country = (h.get("x-vercel-ip-country") ?? "").toUpperCase();
  } catch {
    country = "";
  }
  redirect(country === "ID" ? "/id" : "/en");
}
