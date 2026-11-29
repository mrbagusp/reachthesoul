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
          <MessageCircle size={20} className="text-emerald-600" /> Add WhatsApp
        </h1>
        <p className="text-sm text-muted-foreground mt-1">
          Connect your church&apos;s WhatsApp Business number so AI &amp; your team can reply
          to WhatsApp messages directly from RTS.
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
                WhatsApp fees are paid directly to Meta, not to ReachTheSoul.
              </p>
              <p>
                The WhatsApp Business API charges per message at Meta&apos;s rates. Messages
                that come in from users (they message first) and replies within 24 hours are
                usually <strong>free</strong>. Fees apply when your church sends template
                messages (notifications) outside the 24-hour window.
              </p>
              <p>
                When you connect, you&apos;ll be taken to Meta to enter your number and set up
                a payment method. RTS only provides the connection and a transparent cost
                estimate below.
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
              <p className="font-medium">Connect WhatsApp Business</p>
              <p className="text-muted-foreground text-xs mt-0.5">
                Via Meta Embedded Signup — secure, official, just a few clicks.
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
              <p className="font-medium">Want us to help you set up? (paid)</p>
              <p className="text-muted-foreground text-xs mt-0.5">
                Our team guides you step by step. You still enter your credit card yourself
                at Meta — we never store your payment details.
              </p>
            </div>
          </div>
          <div className="flex gap-2 shrink-0">
            <a
              href={`https://wa.me/${SETUP_HELP_WA}?text=${encodeURIComponent("Hi, I would like help setting up WhatsApp in ReachTheSoul")}`}
              target="_blank"
              rel="noopener noreferrer"
            >
              <Button size="sm" variant="outline" className="gap-1.5">
                <MessageCircle size={14} /> WhatsApp
              </Button>
            </a>
            <a href={`mailto:${SETUP_HELP_EMAIL}?subject=${encodeURIComponent("WhatsApp setup help - RTS")}`}>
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
          For Indonesian users, a prepaid top-up option is being prepared as an alternative to credit-card payment.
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
