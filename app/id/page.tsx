import type { Metadata } from "next";
import LandingClient from "../LandingClient";

export const metadata: Metadata = {
  title: "ReachTheSoul — Penjangkauan & pemuridan bertenaga AI",
  description: "Ubah media sosial pelayanan Anda menjadi alat menjangkau & memuridkan jiwa. AI membalas DM 24/7 dan eskalasi ke Anda saat genting.",
  alternates: { canonical: "https://reachthesoul.org/id", languages: { "en": "/en", "id": "/id" } },
};

export default function IdLanding() {
  return <LandingClient lang="id" />;
}
