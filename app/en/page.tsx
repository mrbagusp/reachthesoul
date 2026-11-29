import type { Metadata } from "next";
import LandingClient from "../LandingClient";

export const metadata: Metadata = {
  title: "ReachTheSoul — AI outreach & discipleship for ministries",
  description: "Turn your ministry's social media into a tool for reaching and discipling souls. AI replies to DMs 24/7 and escalates to you when it matters.",
  alternates: { canonical: "https://reachthesoul.org/en", languages: { "en": "/en", "id": "/id" } },
};

export default function EnLanding() {
  return <LandingClient lang="en" />;
}
