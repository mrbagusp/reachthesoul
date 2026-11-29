"use client";
/**
 * Add WhatsApp — entry point for connecting a church's WhatsApp Business number.
 * Path: app/dashboard/admin/add-whatsapp/page.tsx
 *
 * Gated by the `whatsapp` feature (free plan cannot connect; rtschat_pro+ and
 * all CRM plans can). Reuses the existing connect + billing components.
 *
 * Cost model: the church pays Meta directly for WhatsApp messages. RTS does not
 * charge per message here — it only provides the connection + a transparent
 * estimate. (Indonesia top-up credit is a planned next phase.)
 */
import { MessageCircle, ShieldCheck, Wallet, Info, HeadphonesIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { FeatureGate } from "@/components/feature-gate/FeatureGate";
import { ConnectWhatsAppButton } from "@/components/admin/ConnectWhatsAppButton";
import { WhatsAppBillingNotice } from "@/components/admin/WhatsAppBillingNotice";
import { WhatsAppFeesCard } from "@/components/billing/WhatsAppFeesCard";

// Where "request setup help" sends the church. Change these to your real contacts.
const SETUP_HELP_WA = "6285217971464";   // WhatsApp number (international format, no +)
const SETUP_HELP_EMAIL = "hello@reachthesoul.org";

function AddWhatsAppInner() {
  return (
    <div className="max-w-3xl mx-auto space-y-6 p-4">
      {/* Header */}
      <div>
        <h1 className="text-xl font-semibold flex items-center gap-2">
          <MessageCircle size={20} className="text-emerald-600" /> Tambah WhatsApp
        </h1>
        <p className="text-sm text-muted-foreground mt-1">
          Hubungkan nomor WhatsApp Business gereja agar AI & tim bisa membalas pesan
          WhatsApp langsung dari RTS.
        </p>
      </div>

      {/* Any billing/payment notices (connected but no payment, Meta rejected, etc.) */}
      <WhatsAppBillingNotice />

      {/* Cost responsibility — the key message the user asked for */}
      <Card className="border-amber-200 bg-amber-50">
        <CardContent className="pt-5">
          <div className="flex gap-3">
            <Wallet size={18} className="shrink-0 text-amber-600 mt-0.5" />
            <div className="text-sm text-amber-900/80 space-y-1.5">
              <p className="font-semibold text-amber-900">
                Biaya WhatsApp dibayar langsung ke Meta, bukan ke ReachTheSoul.
              </p>
              <p>
                WhatsApp Business API menagih per pesan sesuai tarif Meta. Pesan yang
                masuk dari user (mereka menghubungi duluan) dan balasan dalam 24 jam
                biasanya <strong>gratis</strong>. Biaya muncul saat gereja mengirim
                pesan template (notifikasi) di luar jendela 24 jam.
              </p>
              <p>
                Saat menghubungkan, kamu akan diarahkan ke Meta untuk memasukkan nomor
                dan mengatur metode pembayaran. RTS hanya menyediakan koneksi dan
                estimasi biaya yang transparan di bawah ini.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Connect button */}
      <Card>
        <CardContent className="pt-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex gap-3">
            <ShieldCheck size={18} className="shrink-0 text-emerald-600 mt-0.5" />
            <div className="text-sm">
              <p className="font-medium">Hubungkan WhatsApp Business</p>
              <p className="text-muted-foreground text-xs mt-0.5">
                Lewat Meta Embedded Signup — aman, resmi, beberapa klik saja.
              </p>
            </div>
          </div>
          <ConnectWhatsAppButton />
        </CardContent>
      </Card>

      {/* Request paid setup help */}
      <Card>
        <CardContent className="pt-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex gap-3">
            <HeadphonesIcon size={18} className="shrink-0 text-sky-600 mt-0.5" />
            <div className="text-sm">
              <p className="font-medium">Mau kami bantu setup? (berbayar)</p>
              <p className="text-muted-foreground text-xs mt-0.5">
                Tim kami memandu langkah demi langkah. Kartu kredit tetap kamu masukkan
                sendiri di Meta — kami tidak pernah menyimpan data pembayaranmu.
              </p>
            </div>
          </div>
          <div className="flex gap-2 shrink-0">
            <a
              href={`https://wa.me/${SETUP_HELP_WA}?text=${encodeURIComponent("Halo, saya mau dibantu setup WhatsApp di ReachTheSoul")}`}
              target="_blank"
              rel="noopener noreferrer"
            >
              <Button size="sm" variant="outline" className="gap-1.5">
                <MessageCircle size={14} /> WhatsApp
              </Button>
            </a>
            <a href={`mailto:${SETUP_HELP_EMAIL}?subject=${encodeURIComponent("Bantuan setup WhatsApp RTS")}`}>
              <Button size="sm" variant="outline">Email</Button>
            </a>
          </div>
        </CardContent>
      </Card>

      {/* Live cost estimate (per Meta rates) */}
      <WhatsAppFeesCard />

      {/* Next-phase note for Indonesia top-up (informational) */}
      <div className="flex gap-2 text-xs text-muted-foreground">
        <Info size={14} className="shrink-0 mt-0.5" />
        <p>
          Untuk pengguna Indonesia, sistem top-up saldo sedang disiapkan sebagai
          alternatif pembayaran kartu kredit.
        </p>
      </div>
    </div>
  );
}

export default function AddWhatsAppPage() {
  return (
    <FeatureGate feature="whatsapp">
      <AddWhatsAppInner />
    </FeatureGate>
  );
}
