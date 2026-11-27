import { onRequest } from "firebase-functions/v2/https";
import { onDocumentCreated } from "firebase-functions/v2/firestore";
import { setGlobalOptions, logger } from "firebase-functions/v2";
import { processIncomingMessage } from "./webhook-processor";
import type { Attachment } from "./webhook-processor";
import { downloadAndUploadMedia, categorizeMimeType, uploadBufferToStorage } from "./media-helper";
import { cleanupExpiredOrgData } from "./data-cleanup";
import { onUserRegistered } from "./new-user-alert";
import { onOnboardingComplete } from "./welcome-emails";
import {
  getSocialAccountById,
  getSocialAccountByFacebookPageId,
  getSocialAccountByInstagramUserId,
  getSocialAccountByWhatsappPhoneId,
  getSocialAccountByFonnteDevice,
} from "./social-accounts";
import type { SocialAccountDoc } from "./social-accounts";
import { verifyMetaSignature } from "./verify-signature";
import { parseWhatsappMessage, parseMessengerMessage } from "./meta-media";
import { recordWhatsappSend } from "./wa-usage";
import { sendTicketEmailReply } from "./email-channel";
import {
  resolveAiCreds, claimAiReply, refundAiSession, maybeSendQuotaAlert, callModel,
  monthKey, SAFETY_SUFFIX, CRISIS_PROMPT, MAX_AI_REPLIES_PER_SESSION,
} from "./ai-platform";
import { sendEmail, wrapInEmailTemplate } from "./emailService";
import { loadChannelConfig } from "./channel-secrets";
import { matchTriggers, parseCrisisJson, alertsWithoutAi, CRISIS_THRESHOLD } from "./escalation";
import { matchAutoReply, autoReplyAllowed } from "./auto-reply";
import * as admin from "firebase-admin";

// Re-export scheduled function so Firebase deploys it
export { cleanupExpiredOrgData };

// New-user email alert to superadmin
export { onUserRegistered };

// Welcome email (triggered by onboarding quiz completion)
export { onOnboardingComplete };

// Campaign Engine (Lead Blaster)
export { createCampaign, processCampaignQueue, processCampaignQueueScheduled } from "./campaignEngine";

// Daily Outreach (auto search gereja per kota + kirim email terjadwal)
// Daily Outreach (auto search gereja per kota + kirim email terjadwal)
export { dailyOutreachJob, dailyOutreachRunNow, runDailyOutreachNow } from "./dailyOutreach";
// Facebook / Instagram OAuth "Connect" flow
export { fbConnectStart, fbConnectCallback } from "./facebook-oauth";
export { waConnectStart, waConnectCallback } from "./whatsapp-onboard";
export { checkSocialAccountTokenHealth } from "./token-health-check";
// WhatsApp fees: pull Meta's own pricing analytics (approximate charges, free vs paid)
export { syncWhatsappPricingScheduled, syncWhatsappPricingNow } from "./wa-pricing-sync";
// Email channel: inbound (Resend webhook), setup callables
export { webhookEmailInbound, listEmailInboxes, createEmailInbox, updateEmailInbox, sendEmailForwardingTest } from "./email-channel";
export { getAiStatus, saveAiKey, removeAiKey, migrateAiKey, aiTest, saveAutoReplyRules } from "./ai-platform";
export { getChannelSettings, saveChannelSettings } from "./channel-secrets";

// Set region to asia-southeast1 (Singapore) — closest to Indonesia
setGlobalOptions({ region: "asia-southeast1" });

// Lazy init Firebase Admin
function getApp(): admin.app.App {
  if (admin.apps.length) return admin.apps[0]!;
  return admin.initializeApp();
}

function getDb() {
  return getApp().firestore();
}

// ────────────────────────────────────────────────────────────────────────────
// Helper: get channel config from organization document (LEGACY FALLBACK)
// Used when social_accounts lookup returns null (no account configured yet)
// ────────────────────────────────────────────────────────────────────────────
async function getChannelConfig(orgId: string): Promise<Record<string, any>> {
  try {
    // Non-secret settings from the org doc + tokens from org_secrets (server-only)
    return await loadChannelConfig(orgId);
  } catch (err) {
    logger.error("[getChannelConfig] Failed:", err);
    return {};
  }
}

// ────────────────────────────────────────────────────────────────────────────
// Helper: fetch real user name from Meta Graph API (FB Messenger / Instagram)
// NEW: RTS was using hardcoded "Facebook User XXXX" — now uses real names
// ────────────────────────────────────────────────────────────────────────────
async function fetchMetaUserProfile(
  psid: string,
  pageAccessToken: string,
  platform: "Facebook" | "Instagram"
): Promise<string> {
  const fallback = `${platform} User ${psid.slice(-4)}`;
  if (!pageAccessToken || !psid) return fallback;

  try {
    // Messenger User Profile API only supports first_name/last_name (no "name" field);
    // Instagram supports name + username. Wrong fields → HTTP 400.
    const fields = platform === "Instagram" ? "name,username" : "first_name,last_name";
    const response = await fetch(
      `https://graph.facebook.com/v21.0/${psid}?fields=${fields}&access_token=${pageAccessToken}`
    );
    if (!response.ok) {
      logger.warn(`[fetchMetaUserProfile] Graph API ${response.status} for ${platform} PSID ${psid}`);
      return fallback;
    }
    const data: any = await response.json();
    const name = platform === "Instagram"
      ? (data?.name ?? "")
      : [data?.first_name, data?.last_name].filter(Boolean).join(" ");
    const username = data?.username ?? "";

    if (name.trim().length > 0) {
      logger.info(`[fetchMetaUserProfile] ${platform} PSID ${psid} → "${name}"`);
      return name.trim();
    }
    // Instagram fallback: use @username if name is empty
    if (username.trim().length > 0) {
      logger.info(`[fetchMetaUserProfile] ${platform} PSID ${psid} → "@${username}"`);
      return `@${username.trim()}`;
    }
    return fallback;
  } catch (err) {
    logger.error(`[fetchMetaUserProfile] Error for ${platform}:`, err);
    return fallback;
  }
}

// ────────────────────────────────────────────────────────────────────────────
// Helper: get credentials for outbound — social_accounts first, fallback org
// ────────────────────────────────────────────────────────────────────────────
async function getOutboundCredentials(
  ticket: Record<string, any>,
  orgId: string
): Promise<{ account: SocialAccountDoc | null; config: Record<string, any> }> {
  // Always load org channelConfig (used as fallback for credentials)
  const config = orgId ? await getChannelConfig(orgId) : {};
  // Try social_accounts first (via ticket.socialAccountId)
  if (ticket.socialAccountId) {
    const account = await getSocialAccountById(ticket.socialAccountId, orgId);
    if (account) return { account, config };
  }
  if (!orgId) {
    logger.warn("[getOutboundCredentials] No socialAccountId and no orgId — cannot get credentials");
    return { account: null, config: {} };
  }
  return { account: null, config };
}

// ────────────────────────────────────────────────────────────────────────────
// OUTBOUND REPLY TRIGGER
// When an agent/AI sends a message, auto-send it to the respondent
// via the original channel.
// NEW: Tries social_accounts credentials first, falls back to org.channelConfig
// ────────────────────────────────────────────────────────────────────────────
export const onMessageCreated = onDocumentCreated(
  "tickets/{ticketId}/messages/{messageId}",
  async (event) => {
    const message = event.data?.data();
    if (!message) return;

    const outboundRoles = ["agent", "admin", "supervisor", "ai"];
    if (!outboundRoles.includes(message.senderRole) || message.isInternal) return;

    const ticketId = event.params.ticketId;
    const db = getDb();

    try {
      const ticketDoc = await db.doc(`tickets/${ticketId}`).get();
      if (!ticketDoc.exists) { logger.error("[onMessageCreated] Ticket not found:", ticketId); return; }
      const ticket = ticketDoc.data()!;
      const channel = ticket.channel ?? "";
      const orgId = ticket.orgId ?? "";

      // Website widget has no push channel back to the visitor (yet).
      // Return early so the reply is NOT mis-routed to Fonnte/WhatsApp when
      // the org's active_whatsapp_provider is "fonnte".
      if (channel === "website") {
        logger.info(`[onMessageCreated] Channel "website" — reply stored in dashboard only`);
        return;
      }

      const respondentDoc = await db.doc(`respondents/${ticket.respondentId}`).get();
      if (!respondentDoc.exists) { logger.error("[onMessageCreated] Respondent not found:", ticket.respondentId); return; }
      const respondent = respondentDoc.data()!;
      const phone = respondent.phone ?? respondent.channelSenderId ?? "";

      // ── Email: reply from the org's ReachTheSoul inbox (threads via [RTS-xxxxx]) ──
      if (channel === "email") {
        const { account } = await getOutboundCredentials(ticket, orgId);
        await sendTicketEmailReply({
          ticketId, ticket, respondent,
          account: account as any,
          content: String(message.content ?? ""),
          messageRef: event.data?.ref,
        });
        return;
      }

      if (!phone && channel !== "facebook" && channel !== "instagram") {
        logger.warn("[onMessageCreated] No phone/senderId for respondent");
        return;
      }

      // Get credentials — social_accounts first, fallback to org config
      const { account, config } = await getOutboundCredentials(ticket, orgId);

      // ── Send via Meta WhatsApp Cloud API (check FIRST) ──
      if (channel === "whatsapp_meta") {
        const waToken = account?.credentials?.accessToken ?? config.meta_access_token ?? config.whatsapp_access_token ?? "";
        const waPhoneId = account?.credentials?.phoneNumberId ?? config.meta_phone_number_id ?? config.whatsapp_phone_number_id ?? "";
        if (!waToken || !waPhoneId) { logger.warn("[onMessageCreated] Meta WA credentials not configured"); return; }

        const cleanPhone = phone.replace(/^\+/, "");
        const response = await fetch(`https://graph.facebook.com/v21.0/${waPhoneId}/messages`, {
          method: "POST",
          headers: { "Authorization": `Bearer ${waToken}`, "Content-Type": "application/json" },
          body: JSON.stringify({ messaging_product: "whatsapp", to: cleanPhone, type: "text", text: { body: message.content } }),
        });
        const result = await response.json().catch(() => ({}));
        logger.info(`[onMessageCreated] Meta WA → ${cleanPhone}:`, JSON.stringify(result));
        // Count delivered messages (for the Meta fee estimate) + detect payment problems
        await recordWhatsappSend(orgId, cleanPhone, response.ok, result);
      }

      // ── Send via Fonnte (WhatsApp) — fallback ──
      else if (channel === "whatsapp_fonnte" || channel === "manual" ||
          config.active_whatsapp_provider === "fonnte") {
        const token = account?.credentials?.token ?? config.fonnte_token ?? "";
        if (!token) { logger.warn("[onMessageCreated] Fonnte token not configured"); return; }

        const cleanPhone = phone.replace(/^\+/, "");
        const response = await fetch("https://api.fonnte.com/send", {
          method: "POST",
          headers: { "Authorization": token },
          body: new URLSearchParams({ target: cleanPhone, message: message.content, type: "text" }),
        });
        const result = await response.json();
        logger.info(`[onMessageCreated] Fonnte → ${cleanPhone}:`, JSON.stringify(result));
      }
      // ── Facebook Messenger ──
      else if (channel === "facebook") {
        const fbToken = account?.credentials?.pageAccessToken ?? config.facebook_page_access_token ?? "";
        if (!fbToken) { logger.warn("[onMessageCreated] Facebook page token not configured"); return; }

        const recipientId = respondent.channelSenderId ?? "";
        if (!recipientId) { logger.warn("[onMessageCreated] No channelSenderId for Facebook"); return; }

        const response = await fetch(`https://graph.facebook.com/v18.0/me/messages?access_token=${fbToken}`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ recipient: { id: recipientId }, message: { text: message.content }, messaging_type: "RESPONSE" }),
        });
        const result = await response.json();
        logger.info(`[onMessageCreated] FB Messenger → ${recipientId}:`, JSON.stringify(result));
      }

      // ── Instagram DM ──
      else if (channel === "instagram") {
        const igToken = account?.credentials?.pageAccessToken ?? config.instagram_access_token ?? config.facebook_page_access_token ?? "";
        if (!igToken) { logger.warn("[onMessageCreated] Instagram token not configured"); return; }

        const recipientId = respondent.channelSenderId ?? "";
        if (!recipientId) { logger.warn("[onMessageCreated] No channelSenderId for Instagram"); return; }

        const response = await fetch(`https://graph.facebook.com/v18.0/me/messages?access_token=${igToken}`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ recipient: { id: recipientId }, message: { text: message.content } }),
        });
        const result = await response.json();
        logger.info(`[onMessageCreated] IG DM → ${recipientId}:`, JSON.stringify(result));
      }

      else {
        logger.info(`[onMessageCreated] Channel "${channel}" — no outbound configured`);
      }

    } catch (err) {
      logger.error("[onMessageCreated] Error:", err);
    }
  }
);

// ────────────────────────────────────────────────────────────────────────────
// 1. WhatsApp Business Cloud API (Meta)
//    Lookup: entry[].changes[].value.metadata.phone_number_id → social_accounts
// ────────────────────────────────────────────────────────────────────────────
export const webhookWhatsapp = onRequest({ cors: true, secrets: ["META_APP_SECRET"], memory: "512MiB", timeoutSeconds: 120 }, async (req, res) => {
  const WA_VERIFY_TOKEN = process.env.WHATSAPP_VERIFY_TOKEN ?? "rts_wa_token";

  if (req.method === "GET") {
    const mode = req.query["hub.mode"];
    const token = req.query["hub.verify_token"];
    const challenge = req.query["hub.challenge"];
    if (mode === "subscribe" && token === WA_VERIFY_TOKEN) { res.status(200).send(challenge); }
    else { res.status(403).json({ error: "Forbidden" }); }
    return;
  }

  if (req.method !== "POST") { res.status(405).send("Method Not Allowed"); return; }

  if (!verifyMetaSignature(req)) { res.status(401).json({ error: "Invalid signature" }); return; }

  const orgId = req.query.org as string;
  if (!orgId) { res.status(400).json({ error: "Missing org parameter" }); return; }

  try {
    const body = req.body;
    const value = body?.entry?.[0]?.changes?.[0]?.value;

    if (value?.messages?.length) {
      // Extract phone_number_id for social_accounts lookup
      const phoneNumberId = value?.metadata?.phone_number_id ?? "";
      let account: SocialAccountDoc | null = null;
      if (phoneNumberId) {
        account = await getSocialAccountByWhatsappPhoneId(phoneNumberId, orgId);
        if (account) logger.info(`[webhookWhatsapp] Matched social_account: ${account.displayName} (${account.id})`);
      }

      // Token for downloading media: social_accounts first, fallback to org config
      let waToken: string = account?.credentials?.accessToken ?? "";
      if (!waToken && (value.messages as any[]).some((m: any) => m.type !== "text")) {
        const cfg = await getChannelConfig(orgId);
        waToken = cfg.meta_access_token ?? cfg.whatsapp_access_token ?? "";
      }

      for (const msg of value.messages as any[]) {
        const parsed = await parseWhatsappMessage(msg, waToken, orgId);
        if (!parsed) continue; // reactions / system events
        const contact = (value.contacts as any[])?.find((c: any) => c.wa_id === msg.from);
        const phone = `+${msg.from}`;
        await processIncomingMessage({
          orgId,
          channel: "whatsapp_meta",
          senderId: msg.from,
          senderName: contact?.profile?.name ?? phone,
          senderPhone: phone,
          message: parsed.text,
          attachments: parsed.attachments.length > 0 ? parsed.attachments : undefined,
          rawPayload: body,
          socialAccountId: account?.id,
          programName: account?.programName,
        });
      }
    }
    res.status(200).json({ status: "ok" });
  } catch (err) {
    console.error("[webhookWhatsapp]", err);
    res.status(500).json({ error: "Internal error" });
  }
});

// ────────────────────────────────────────────────────────────────────────────
// 2. WhatsApp via Fonnte / Wablas (POST only)
//    Lookup: body.device (device phone number) → social_accounts
// ────────────────────────────────────────────────────────────────────────────
export const webhookFonnte = onRequest({ cors: true }, async (req, res) => {
  if (req.method !== "POST") { res.status(405).send("Method Not Allowed"); return; }

  const orgId = req.query.org as string;
  if (!orgId) { res.status(400).json({ error: "Missing org parameter" }); return; }

  try {
    const body = req.body;
    logger.info(`[webhookFonnte] RAW BODY: ${JSON.stringify(body).substring(0, 500)}`);
    const sender = String(body.sender ?? "").replace(/\D/g, "");
    const phone = sender.startsWith("+") ? sender : `+${sender}`;
    const name = String(body.name ?? phone);
    const message = String(body.message ?? "");
    const device = String(body.device ?? "").replace(/\D/g, "");

    logger.info(`[webhookFonnte] Incoming — sender: ${sender}, device: ${device}, fromMe: ${body.fromMe}, message: "${message.substring(0, 50)}..."`);

    // ── Echo detection ──
    const isEcho = body.fromMe === true || body.from_me === true ||
                   body.isFromMe === true || body.is_from_me === true ||
                   message.includes("_Sent via fonnte.com_") ||
                   message.includes("Sent via fonnte") ||
                   body.status === "sent" || body.status === "delivered" || body.status === "read" ||
                   (device && sender === device) ||
                   !message.trim();

    if (isEcho) { res.status(200).json({ status: "ok", skipped: "echo" }); return; }

    // ── Social accounts lookup by device number ──
    let account: SocialAccountDoc | null = null;
    if (device) {
      account = await getSocialAccountByFonnteDevice(device, orgId);
      if (account) logger.info(`[webhookFonnte] Matched social_account: ${account.displayName} (${account.id})`);
    }

    // ── Self-loop / echo prevention via org config (fallback) ──
    const db = getDb();
    const orgDoc = await db.doc(`organizations/${orgId}`).get();

    // Check own number
    const ownNumber = account?.credentials?.deviceNumber
      ?? String(orgDoc.exists ? (orgDoc.data()?.channelConfig?.fonnte_device_number ?? "") : "").replace(/\D/g, "");
    if (ownNumber && sender === ownNumber) {
      res.status(200).json({ status: "ok", skipped: "self-message" });
      return;
    }

    // Anti-echo: check last AI reply
    if (message.trim() && orgDoc.exists) {
      const lastAIReply = orgDoc.data()?.channelConfig?.last_ai_reply ?? "";
      if (lastAIReply && message.trim() === lastAIReply.trim()) {
        logger.info(`[webhookFonnte] Skipping echo — message matches last AI reply`);
        res.status(200).json({ status: "ok", skipped: "echo-duplicate" });
        return;
      }
    }

    // Parse attachments
    const attachments = await parseFonnteAttachments(body);

    await processIncomingMessage({
      orgId,
      channel: "whatsapp_fonnte",
      senderId: String(body.sender ?? ""),
      senderName: name,
      senderPhone: phone,
      message: message || "",
      attachments: attachments.length > 0 ? attachments : undefined,
      rawPayload: body,
      socialAccountId: account?.id,
      programName: account?.programName,
    });
    res.status(200).json({ status: "ok" });
  } catch (err) {
    console.error("[webhookFonnte]", err);
    res.status(500).json({ error: "Internal error" });
  }
});

// Parse Fonnte attachments
async function parseFonnteAttachments(body: any): Promise<any[]> {
  const attachments: any[] = [];
  const mediaUrl = body.url ?? body.media ?? body.file;
  const mediaType = (body.type ?? "").toLowerCase();

  if (mediaUrl && mediaType && mediaType !== "text") {
    const tempTicketId = "incoming";
    const tempMessageId = `fonnte_${Date.now()}`;
    const uploaded = await downloadAndUploadMedia(mediaUrl, tempTicketId, tempMessageId);
    if (uploaded) {
      attachments.push({
        type: categorizeMimeType(uploaded.mimeType) || mediaType,
        url: uploaded.url,
        originalUrl: mediaUrl,
        mimeType: uploaded.mimeType,
        filename: body.filename ?? uploaded.filename,
        size: uploaded.size,
        caption: body.message ?? "",
      });
    }
  }
  return attachments;
}

// ────────────────────────────────────────────────────────────────────────────
// 2b. Website Chat Widget  (public/widget.js talks to this endpoint)
//     URL: https://asia-southeast1-reachthesoul-prod.cloudfunctions.net/webhookWidget?org=<orgId>
//
//     POST  { sender, name, message }      → visitor sends a message (creates/updates ticket)
//     GET   ?org=&visitor=&since=<ms>      → visitor fetches conversation (counselor + AI replies)
//
//     The visitor id is a random secret generated in the visitor's browser;
//     only someone holding it can read that conversation.
// ────────────────────────────────────────────────────────────────────────────
const WIDGET_VISIBLE_ROLES = ["respondent", "agent", "admin", "supervisor", "ai"];

// Files visitors may send through the widget (keep in sync with public/widget.js)
const WIDGET_MAX_FILE_BYTES = 5 * 1024 * 1024; // 5 MB
const WIDGET_ALLOWED_MIME: Record<string, string> = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/gif": ".gif",
  "image/webp": ".webp",
  "application/pdf": ".pdf",
  "application/msword": ".doc",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document": ".docx",
  "text/plain": ".txt",
};

function safeFileName(name: string, ext: string): string {
  const base = String(name || "file").replace(/\.[^.]*$/, "")
    .replace(/[^a-zA-Z0-9-_ ]/g, "").trim().replace(/\s+/g, "_").substring(0, 60) || "file";
  return base + ext;
}

async function findWidgetRespondentId(orgId: string, visitorId: string): Promise<string | null> {
  const snap = await getDb().collection("respondents")
    .where("orgId", "==", orgId)
    .where("senderKey", "==", visitorId)
    .where("channelFamily", "==", "website")
    .limit(1).get();
  if (!snap.empty) return snap.docs[0].id;
  // Fallback for respondents created before senderKey existed
  const legacy = await getDb().collection("respondents")
    .where("orgId", "==", orgId)
    .where("channelSenderId", "==", visitorId)
    .limit(1).get();
  return legacy.empty ? null : legacy.docs[0].id;
}

export const webhookWidget = onRequest({ cors: true }, async (req, res) => {
  const orgId = String(req.query.org ?? "").trim();
  if (!orgId) { res.status(400).json({ error: "Missing org parameter" }); return; }

  try {
    // ── GET: fetch conversation for this visitor ──
    if (req.method === "GET") {
      const visitorId = String(req.query.visitor ?? "").trim().substring(0, 100);
      const since = Number(req.query.since ?? 0) || 0;
      if (!visitorId) { res.status(400).json({ error: "Missing visitor" }); return; }

      const respondentId = await findWidgetRespondentId(orgId, visitorId);
      if (!respondentId) { res.status(200).json({ messages: [] }); return; }

      const ticketSnap = await getDb().collection("tickets")
        .where("respondentId", "==", respondentId).get();
      const tickets = ticketSnap.docs
        .filter((d) => d.data().orgId === orgId)
        .sort((a, b) => (b.data().createdAt?.toMillis?.() ?? 0) - (a.data().createdAt?.toMillis?.() ?? 0))
        .slice(0, 3); // latest 3 conversations is plenty for the widget

      const out: {
        id: string; from: "me" | "them"; name: string; text: string; ts: number;
        attachments?: { type: string; url: string; filename?: string; mimeType?: string }[];
      }[] = [];
      for (const t of tickets) {
        let q: admin.firestore.Query = getDb().collection(`tickets/${t.id}/messages`).orderBy("createdAt", "asc");
        if (since > 0) q = q.where("createdAt", ">", admin.firestore.Timestamp.fromMillis(since));
        const msgs = await q.limit(100).get();
        for (const m of msgs.docs) {
          const d = m.data();
          if (d.isInternal || !WIDGET_VISIBLE_ROLES.includes(d.senderRole)) continue;
          const ts = d.createdAt?.toMillis?.() ?? 0;
          if (!ts) continue; // serverTimestamp not resolved yet — will come next poll
          out.push({
            id: m.id,
            from: d.senderRole === "respondent" ? "me" : "them",
            name: d.senderRole === "ai" ? "Assistant" : d.senderRole === "respondent" ? "" : (d.senderName ?? "Team"),
            text: String(d.content ?? ""),
            ts,
            ...(Array.isArray(d.attachments) && d.attachments.length > 0
              ? {
                attachments: d.attachments
                  .filter((a: any) => a && typeof a.url === "string")
                  .map((a: any) => ({ type: a.type ?? "other", url: a.url, filename: a.filename, mimeType: a.mimeType })),
              }
              : {}),
          });
        }
      }
      out.sort((a, b) => a.ts - b.ts);
      res.set("Cache-Control", "no-store");
      res.status(200).json({ messages: out.slice(-100) });
      return;
    }

    if (req.method !== "POST") { res.status(405).send("Method Not Allowed"); return; }

    // ── POST: visitor sends a message ──
    const body = req.body ?? {};
    const visitorId = String(body.sender ?? "").trim().substring(0, 100);
    const name = (String(body.name ?? "").trim() || "Website Visitor").substring(0, 100);
    const message = String(body.message ?? "").trim().substring(0, 4000);

    if (!visitorId) { res.status(400).json({ error: "Missing sender (visitor id)" }); return; }

    // Optional attachment: { name, type, data(base64) }
    const rawAtt = body.attachment && typeof body.attachment === "object" ? body.attachment : null;
    let attBuffer: Buffer | null = null;
    let attMime = "";
    let attName = "";
    if (rawAtt) {
      attMime = String(rawAtt.type ?? "").toLowerCase();
      const ext = WIDGET_ALLOWED_MIME[attMime];
      if (!ext) { res.status(415).json({ error: "File type not allowed" }); return; }
      const b64 = String(rawAtt.data ?? "").replace(/^data:[^,]*,/, "");
      attBuffer = Buffer.from(b64, "base64");
      if (!attBuffer.length) { res.status(400).json({ error: "Empty file" }); return; }
      if (attBuffer.length > WIDGET_MAX_FILE_BYTES) { res.status(413).json({ error: "File too large (max 5 MB)" }); return; }
      attName = safeFileName(String(rawAtt.name ?? ""), ext);
    }

    if (!message && !attBuffer) { res.status(200).json({ status: "ok", skipped: "empty" }); return; }

    // Multi-tenant guard: only accept messages for organizations that exist,
    // so a random ?org= value can't create orphan tickets.
    const orgDoc = await getDb().collection("organizations").doc(orgId).get();
    if (!orgDoc.exists) {
      logger.warn(`[webhookWidget] Unknown org: ${orgId}`);
      res.status(404).json({ error: "Unknown organization" });
      return;
    }

    logger.info(`[webhookWidget] org=${orgId} visitor=${visitorId} msg="${message.substring(0, 50)}..."`);

    let attachments: Attachment[] | undefined;
    if (attBuffer) {
      const visitorFolder = visitorId.replace(/[^a-zA-Z0-9_-]/g, "").substring(0, 64) || "visitor";
      const storagePath = `attachments/widget/${orgId}/${visitorFolder}/${Date.now()}_${attName}`;
      const url = await uploadBufferToStorage(attBuffer, attMime, storagePath);
      attachments = [{
        type: categorizeMimeType(attMime),
        url,
        mimeType: attMime,
        filename: attName,
        size: attBuffer.length,
      }];
    }

    // Attachment-only message: give it a short text so AI auto-reply and
    // ticket previews never see an empty message body.
    const messageText = message || (attachments
      ? (attachments[0].type === "image" ? "[Photo]" : `[File] ${attName}`)
      : "");

    const { attachment: _omitFile, ...payloadWithoutFile } = body;
    const result = await processIncomingMessage({
      orgId,
      channel: "website",
      senderId: visitorId,
      senderName: name,
      message: messageText,
      attachments,
      rawPayload: {
        ...payloadWithoutFile,
        pageUrl: String(body.pageUrl ?? "").substring(0, 500),
        ...(attachments ? { attachment: { name: attName, type: attMime, size: attBuffer!.length } } : {}),
      },
    });

    res.status(200).json({ status: "ok", ticketNumber: result?.ticketNumber ?? null });
  } catch (err) {
    logger.error("[webhookWidget] Error:", err);
    res.status(500).json({ error: "Internal error" });
  }
});

// ────────────────────────────────────────────────────────────────────────────
// 3. Instagram Direct Message (Meta)
//    Lookup: entry[].id (IG Business Account ID) → social_accounts
//    NEW: Uses fetchMetaUserProfile for real sender names
// ────────────────────────────────────────────────────────────────────────────
export const webhookInstagram = onRequest({ cors: true, secrets: ["META_APP_SECRET"], memory: "512MiB", timeoutSeconds: 120 }, async (req, res) => {
  const IG_VERIFY_TOKEN = process.env.INSTAGRAM_VERIFY_TOKEN ?? "rts_ig_token";

  if (req.method === "GET") {
    const mode = req.query["hub.mode"];
    const token = req.query["hub.verify_token"];
    const challenge = req.query["hub.challenge"];
    if (mode === "subscribe" && token === IG_VERIFY_TOKEN) { res.status(200).send(challenge); }
    else { res.status(403).json({ error: "Forbidden" }); }
    return;
  }

  if (req.method !== "POST") { res.status(405).send("Method Not Allowed"); return; }

  if (!verifyMetaSignature(req)) { res.status(401).json({ error: "Invalid signature" }); return; }

  const orgId = req.query.org as string;
  if (!orgId) { res.status(400).json({ error: "Missing org parameter" }); return; }

  try {
    const body = req.body;
    const messaging = body?.entry?.[0]?.messaging ?? [];
    const igAccountId = String(body?.entry?.[0]?.id ?? "");

    // ── Social accounts lookup by IG Account ID ──
    let account: SocialAccountDoc | null = null;
    if (igAccountId) {
      account = await getSocialAccountByInstagramUserId(igAccountId, orgId);
      if (account) logger.info(`[webhookInstagram] Matched social_account: ${account.displayName} (${account.id})`);
    }

    // Get token: social_accounts first, fallback to org config
    const igToken = account?.credentials?.pageAccessToken
      ?? (await getChannelConfig(orgId)).instagram_access_token
      ?? (await getChannelConfig(orgId)).facebook_page_access_token
      ?? "";

    for (const event of messaging as any[]) {
      if (!event.message) continue;
      // ── Guard: skip echo (pesan yang akun kita sendiri kirim) ──
      if (event.message?.is_echo === true) {
        logger.info("[webhookInstagram] Skipping echo message");
        continue;
      }
      const senderId = String(event.sender?.id ?? "");
      // Jaring pengaman: kalau pengirim = akun IG kita sendiri, skip
      if (senderId === igAccountId) {
        logger.info("[webhookInstagram] Skipping own message (sender === igAccountId)");
        continue;
      }

      // NEW: Fetch real IG user name instead of hardcoded "Instagram User XXXX"
      const senderName = igToken
        ? await fetchMetaUserProfile(senderId, igToken, "Instagram")
        : `Instagram User ${senderId.slice(-4)}`;

      const parsed = await parseMessengerMessage(event.message, "instagram", orgId);
      if (!parsed) continue;

      await processIncomingMessage({
        orgId,
        channel: "instagram",
        senderId,
        senderName,
        message: parsed.text,
        attachments: parsed.attachments.length > 0 ? parsed.attachments : undefined,
        rawPayload: body,
        socialAccountId: account?.id,
        programName: account?.programName,
      });
    }
    res.status(200).json({ status: "ok" });
  } catch (err) {
    console.error("[webhookInstagram]", err);
    res.status(500).json({ error: "Internal error" });
  }
});

// ────────────────────────────────────────────────────────────────────────────
// 4. Facebook Messenger (Meta)
//    Lookup: entry[].id (Page ID) → social_accounts
//    NEW: Uses fetchMetaUserProfile for real sender names
// ────────────────────────────────────────────────────────────────────────────
export const webhookFacebook = onRequest({ cors: true, secrets: ["META_APP_SECRET"], memory: "512MiB", timeoutSeconds: 120 }, async (req, res) => {
  const FB_VERIFY_TOKEN = process.env.FACEBOOK_VERIFY_TOKEN ?? "rts_fb_token";

  if (req.method === "GET") {
    const mode = req.query["hub.mode"];
    const token = req.query["hub.verify_token"];
    const challenge = req.query["hub.challenge"];
    if (mode === "subscribe" && token === FB_VERIFY_TOKEN) { res.status(200).send(challenge); }
    else { res.status(403).json({ error: "Forbidden" }); }
    return;
  }

  if (req.method !== "POST") { res.status(405).send("Method Not Allowed"); return; }

  if (!verifyMetaSignature(req)) { res.status(401).json({ error: "Invalid signature" }); return; }

  const orgId = req.query.org as string;
  if (!orgId) { res.status(400).json({ error: "Missing org parameter" }); return; }

  try {
    const body = req.body;
    const messaging = body?.entry?.[0]?.messaging ?? [];
    const pageId = String(body?.entry?.[0]?.id ?? "");

    // ── Social accounts lookup by Page ID ──
    let account: SocialAccountDoc | null = null;
    if (pageId) {
      account = await getSocialAccountByFacebookPageId(pageId, orgId);
      if (account) logger.info(`[webhookFacebook] Matched social_account: ${account.displayName} (${account.id})`);
    }

    // Get token: social_accounts first, fallback to org config
    const pageToken = account?.credentials?.pageAccessToken
      ?? (await getChannelConfig(orgId)).facebook_page_access_token
      ?? "";

    for (const event of messaging as any[]) {
      if (!event.message) continue;
      // ── Guard: skip echo (pesan yang Page kita sendiri kirim) ──
      if (event.message?.is_echo === true) {
        logger.info("[webhookFacebook] Skipping echo message");
        continue;
      }
      const senderId = String(event.sender?.id ?? "");
      // Jaring pengaman: kalau pengirim = Page kita sendiri, skip
      if (senderId === pageId) {
        logger.info("[webhookFacebook] Skipping own message (sender === pageId)");
        continue;
      }

      // NEW: Fetch real FB user name instead of hardcoded "Facebook User XXXX"
      const senderName = pageToken
        ? await fetchMetaUserProfile(senderId, pageToken, "Facebook")
        : `Facebook User ${senderId.slice(-4)}`;

      const parsed = await parseMessengerMessage(event.message, "facebook", orgId);
      if (!parsed) continue;

      await processIncomingMessage({
        orgId,
        channel: "facebook",
        senderId,
        senderName,
        message: parsed.text,
        attachments: parsed.attachments.length > 0 ? parsed.attachments : undefined,
        rawPayload: body,
        socialAccountId: account?.id,
        programName: account?.programName,
      });
    }
    res.status(200).json({ status: "ok" });
  } catch (err) {
    console.error("[webhookFacebook]", err);
    res.status(500).json({ error: "Internal error" });
  }
});

// ────────────────────────────────────────────────────────────────────────────
// 5. Inbound Call log (VOIP / PBX / manual)
//    No social_accounts lookup — uses orgId only
// ────────────────────────────────────────────────────────────────────────────
export const webhookCall = onRequest({ cors: true }, async (req, res) => {
  const CALL_TOKEN = process.env.CALL_WEBHOOK_TOKEN ?? "";

  if (req.method !== "POST") { res.status(405).send("Method Not Allowed"); return; }

  const authHeader = req.headers["authorization"] ?? "";
  if (CALL_TOKEN && authHeader.replace("Bearer ", "") !== CALL_TOKEN) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  try {
    const body = req.body;
    const phone = String(body.phone ?? "").trim();
    if (!phone) { res.status(400).json({ error: "phone is required" }); return; }

    const orgId = req.query.org as string;
    if (!orgId) { res.status(400).json({ error: "Missing org parameter" }); return; }

    const name = String(body.name ?? phone);
    const message = String(body.subject ?? body.notes ?? "Inbound call");

    await processIncomingMessage({
      orgId,
      channel: "call",
      senderId: phone,
      senderName: name,
      senderPhone: phone,
      message,
      rawPayload: body,
    });
    res.status(200).json({ status: "ok" });
  } catch (err) {
    console.error("[webhookCall]", err);
    res.status(500).json({ error: "Internal error" });
  }
});

// ────────────────────────────────────────────────────────────────────────────
// AI AUTO-REPLY TRIGGER
// Config read from organizations/{orgId}.aiConfig
// Future: override per social_account via aiSettings
// ────────────────────────────────────────────────────────────────────────────
export const onRespondentMessage = onDocumentCreated(
  {
    document: "tickets/{ticketId}/messages/{messageId}",
    timeoutSeconds: 60,
  },
  async (event) => {
    const message = event.data?.data();
    if (!message) return;

    if (message.senderRole !== "respondent" || message.isInternal) return;

    const ticketId = event.params.ticketId;
    const db = getDb();

    try {
      const ticketDoc = await db.doc(`tickets/${ticketId}`).get();
      if (!ticketDoc.exists) return;
      const ticket = ticketDoc.data()!;

      if (ticket.handledBy === "human" || ticket.handledBy === "escalated") {
        logger.info(`[onRespondentMessage] Ticket ${ticketId} is ${ticket.handledBy}, skipping AI`);
        return;
      }

      const orgId = ticket.orgId ?? "";
      if (!orgId) { logger.info("[onRespondentMessage] No orgId on ticket"); return; }

      const orgDoc = await db.doc(`organizations/${orgId}`).get();
      if (!orgDoc.exists) { logger.info("[onRespondentMessage] Organization not found"); return; }
      const aiConfig = orgDoc.data()?.aiConfig ?? {};

      if (!aiConfig.enabled || !aiConfig.autoReply) {
        logger.info("[onRespondentMessage] AI disabled or autoReply off");
        return;
      }

      // Idempotency checks
      const messageId = event.params.messageId;
      const messageCreatedAt = message.createdAt?.toMillis?.() ?? Date.now();

      const recentMessages = await db.collection(`tickets/${ticketId}/messages`)
        .orderBy("createdAt", "desc").limit(5).get();
      const now = Date.now();
      const hasRecentAI = recentMessages.docs.some((d) => {
        const data = d.data();
        if (data.senderRole !== "ai") return false;
        return (now - (data.createdAt?.toMillis?.() ?? 0)) < 5000;
      });
      if (hasRecentAI) {
        logger.info(`[onRespondentMessage] AI replied within last 5s, skipping`);
        return;
      }

      const laterMessages = await db.collection(`tickets/${ticketId}/messages`)
        .where("createdAt", ">", new Date(messageCreatedAt)).limit(5).get();
      const alreadyReplied = laterMessages.docs.some((d) => {
        const data = d.data();
        return data.senderRole === "ai" && data.aiGenerated === true;
      });
      if (alreadyReplied) {
        logger.info(`[onRespondentMessage] Already replied to ${messageId}, skipping`);
        return;
      }

      // Channel toggle check
      const channel = ticket.channel ?? "";
      const channelToggles = aiConfig.channelToggles ?? {};
      const channelKey =
        channel === "whatsapp_fonnte" || channel === "whatsapp_meta" ? "WhatsApp" :
        channel === "facebook" ? "Facebook" :
        channel === "instagram" ? "Instagram" :
        channel === "call" ? "Call" :
        channel === "website" ? "Website" :
        channel === "email" ? "Email" : channel;
      // Email AI auto-reply is OFF unless explicitly enabled (forwarded mail can include
      // newsletters/notifications that should not get an automatic answer).
      if (channel === "email" && channelToggles["Email"] !== true) {
        logger.info(`[onRespondentMessage] AI auto-reply not enabled for Email`);
        return;
      }
      if (channelToggles[channelKey] === false) {
        logger.info(`[onRespondentMessage] AI disabled for channel ${channelKey}`);
        return;
      }

      // ── Escalation triggers (rules in escalation.ts) ──
      // Prayer / salvation / baptism words only TAG the ticket; the AI keeps replying.
      // Crisis / counseling words get a semantic AI check; only a confirmed crisis alerts.
      const messageContent = (message.content ?? "").toLowerCase();
      const matches = matchTriggers(messageContent, aiConfig.escalationTriggers ?? []);
      const checkMatches = matches.filter((m) => m.mode === "check");
      const tagMatches = matches.filter((m) => m.mode === "tag");
      const handoffMatch = matches.find((m) => m.mode === "handoff") ?? null;

      let detectedTrigger: string | null = null;
      let escalationMethod: "keyword" | "ai_contextual" = "keyword";
      let aiAnalysis: string | null = null;

      // Built-in RTS AI (plan quota) or the church's own key (BYOK) — see ai-platform.ts
      const creds = await resolveAiCreds(orgId, orgDoc.data());
      const systemPrompt = (aiConfig.systemPrompt || "You are a compassionate Christian care assistant.") + SAFETY_SUFFIX;

      // Semantic crisis check: whenever crisis/counseling words appear, or on every message
      // when "AI contextual detection" is on. Not counted as a session; runs even over quota.
      let semanticRan = false;
      let semanticNote = "";
      if ((checkMatches.length > 0 || aiConfig.aiContextualDetection) && creds) {
        try {
          const contextSnap = await db.collection(`tickets/${ticketId}/messages`)
            .orderBy("createdAt", "desc").limit(6).get();
          const contextMessages = contextSnap.docs
            .reverse()
            .filter((d) => !d.data().isInternal)
            .map((d) => `[${d.data().senderRole}]: ${d.data().content ?? ""}`)
            .join("\n");
          const userPrompt = `Conversation context:\n${contextMessages}\n\nLatest message from respondent:\n"${message.content ?? ""}"`;
          const raw = await callModel(creds, CRISIS_PROMPT, [{ role: "user", content: userPrompt }], { maxTokens: 200, temperature: 0.1 });
          const parsed = parseCrisisJson(raw);
          if (parsed) {
            semanticRan = true;
            if (parsed.needsEscalation && parsed.confidence >= CRISIS_THRESHOLD) {
              detectedTrigger = parsed.reason || checkMatches[0]?.reason || "grief_or_crisis";
              escalationMethod = "ai_contextual";
              aiAnalysis = parsed.analysis ?? "AI detected crisis signals in the conversation";
              logger.info(`[onRespondentMessage] Crisis confirmed by AI: ${detectedTrigger} (${parsed.confidence})`);
            } else {
              semanticNote = parsed.analysis ? ` AI check: no immediate crisis (${parsed.analysis}).` : " AI check: no immediate crisis.";
              logger.info(`[onRespondentMessage] AI check: no crisis (${parsed.confidence})`);
            }
          }
        } catch (aiDetectErr) {
          logger.error("[onRespondentMessage] AI crisis check error:", aiDetectErr);
        }
      }
      // Safety fallback: no AI available (or it failed) → grief/crisis words still alert
      if (!detectedTrigger && !semanticRan) {
        const fb = checkMatches.find((m) => alertsWithoutAi(m.reason));
        if (fb) { detectedTrigger = fb.reason; escalationMethod = "keyword"; }
      }

      // Matched words that were not a confirmed crisis → tag the ticket for follow-up (once per tag)
      if (!detectedTrigger) {
        const already: string[] = Array.isArray(ticket.aiTags) ? ticket.aiTags : [];
        const fresh = [...tagMatches, ...checkMatches].filter((m, i, arr) =>
          !already.includes(m.reason) && arr.findIndex((x) => x.reason === m.reason) === i);
        if (fresh.length) {
          try {
            await db.doc(`tickets/${ticketId}`).update({
              aiTags: admin.firestore.FieldValue.arrayUnion(...fresh.map((m) => m.reason)),
              needsFollowUp: true,
              updatedAt: admin.firestore.FieldValue.serverTimestamp(),
            });
            await db.collection(`tickets/${ticketId}/messages`).add({
              senderId: "system", senderName: "System", senderRole: "system", isInternal: true,
              content: `🏷️ Tagged for follow-up: ${fresh.map((m) => `${m.label} ("${m.keywords[0]}")`).join(", ")}. The AI keeps replying; no urgent alert was sent.${checkMatches.length ? semanticNote : ""}`,
              createdAt: admin.firestore.FieldValue.serverTimestamp(),
            });
          } catch (tagErr) { logger.error("[onRespondentMessage] Tagging failed:", tagErr); }
        }
      }

      // "Talk to a human" (and custom triggers): a person takes over, no emergency alert
      if (!detectedTrigger && handoffMatch) {
        await db.doc(`tickets/${ticketId}`).update({
          handledBy: "escalated",
          escalation: { reason: handoffMatch.reason, method: "keyword" },
          updatedAt: admin.firestore.FieldValue.serverTimestamp(),
        });
        await db.collection(`tickets/${ticketId}/messages`).add({
          senderId: "system", senderName: "System", senderRole: "system", isInternal: true,
          content: `👤 Handed to the care team (${handoffMatch.label}: "${handoffMatch.keywords[0]}").`,
          createdAt: admin.firestore.FieldValue.serverTimestamp(),
        });
        await db.collection(`tickets/${ticketId}/messages`).add({
          senderId: "ai_assistant", senderName: "AI Assistant", senderRole: "ai", isInternal: false, aiGenerated: true,
          content: aiConfig.escalationReplyMessage
            ?? "Thank you for reaching out. I'm connecting you with a team member who can assist you personally. They'll be with you shortly! 🙏",
          createdAt: admin.firestore.FieldValue.serverTimestamp(),
        });
        return;
      }

      if (detectedTrigger) {
        logger.info(`[onRespondentMessage] Escalation detected (${escalationMethod}): ${detectedTrigger}`);

        const escalationData: Record<string, any> = {
          reason: detectedTrigger,
          method: escalationMethod,
        };
        if (escalationMethod === "ai_contextual" && aiAnalysis) {
          escalationData.aiAnalysis = aiAnalysis;
        }

        await db.doc(`tickets/${ticketId}`).update({
          handledBy: "escalated",
          escalation: escalationData,
          priority: "high",
          updatedAt: admin.firestore.FieldValue.serverTimestamp(),
        });

        const systemNote = escalationMethod === "ai_contextual"
          ? `⚠️ Escalated to human agent (AI contextual detection: ${detectedTrigger})\n💡 AI Analysis: ${aiAnalysis}`
          : `⚠️ Escalated to human agent (keyword trigger: ${detectedTrigger})`;
        await db.collection(`tickets/${ticketId}/messages`).add({
          senderId: "system", senderName: "System", senderRole: "system",
          content: systemNote, isInternal: true,
          createdAt: admin.firestore.FieldValue.serverTimestamp(),
        });

        const escalationReply = aiConfig.escalationReplyMessage
          ?? "Thank you for reaching out. I'm connecting you with a team member who can assist you personally. They'll be with you shortly! 🙏";
        await db.collection(`tickets/${ticketId}/messages`).add({
          senderId: "ai_assistant", senderName: "AI Assistant", senderRole: "ai",
          content: escalationReply, isInternal: false, aiGenerated: true,
          createdAt: admin.firestore.FieldValue.serverTimestamp(),
        });

        try {
          await db.doc(`organizations/${orgId}`).update({ "channelConfig.last_ai_reply": escalationReply });
        } catch (e) { /* non-critical */ }

        // Emergency notification
        try {
          const orgData = orgDoc.data();
          const emergencyContacts = orgData?.emergencyContacts ?? [];
          const channelConfig = await loadChannelConfig(orgId, orgData);
          const fonnteToken = channelConfig.fonnte_token ?? "";

          const respondentDoc = await db.doc(`respondents/${ticket.respondentId}`).get();
          const respondentName = respondentDoc.exists ? (respondentDoc.data()?.displayName ?? "Unknown") : "Unknown";
          const ticketNumber = ticket.ticketNumber ?? ticketId;

          if (fonnteToken && emergencyContacts.length > 0) {
            const methodLabel = escalationMethod === "ai_contextual" ? "AI Contextual Detection" : "Keyword Match";
            const alertMessage = `🚨 *URGENT ESCALATION*\n\nRespondent: *${respondentName}*\nTicket: *${ticketNumber}*\nTrigger: *${detectedTrigger}*\nDetection: *${methodLabel}*\n${aiAnalysis ? `AI Analysis: _${aiAnalysis}_\n` : ""}Message: "${messageContent.substring(0, 200)}"\n\n⚡ Please check the dashboard immediately.\n🔗 https://reachthesoul.org/dashboard/tickets/${ticketId}`;
            for (const contact of emergencyContacts) {
              const contactPhone = String(contact.phone ?? "").replace(/\D/g, "");
              if (!contactPhone) continue;
              try {
                await fetch("https://api.fonnte.com/send", {
                  method: "POST",
                  headers: { "Authorization": fonnteToken, "Content-Type": "application/json" },
                  body: JSON.stringify({ target: contactPhone, message: alertMessage }),
                });
                logger.info(`[onRespondentMessage] Emergency alert sent to ${contact.name}`);
              } catch (sendErr) { logger.error(`[onRespondentMessage] Alert failed:`, sendErr); }
            }
          }
          // Email alert (works everywhere, not only where Fonnte WhatsApp is set up)
          const emailContacts = (emergencyContacts as any[]).filter((c) => /\S+@\S+\.\S+/.test(String(c?.email ?? "")));
          if (emailContacts.length > 0) {
            const methodLabel = escalationMethod === "ai_contextual" ? "AI contextual detection" : "Keyword match";
            const subject = `Urgent: ${respondentName} may need help now (${ticketNumber})`;
            const body = `An incoming message was flagged for urgent pastoral follow-up.\n\nPerson: ${respondentName}\nTicket: ${ticketNumber}\nReason: ${detectedTrigger}\nDetection: ${methodLabel}${aiAnalysis ? `\nAI analysis: ${aiAnalysis}` : ""}\n\nMessage:\n"${String(message.content ?? "").substring(0, 500)}"\n\nOpen the conversation: https://reachthesoul.org/dashboard/tickets/${ticketId}\n\nIf someone may be in immediate danger, contact local emergency services.`;
            for (const contact of emailContacts) {
              try {
                await sendEmail({ to: String(contact.email).trim(), subject, html: wrapInEmailTemplate(body, subject, { lang: "en" }) });
                logger.info(`[onRespondentMessage] Emergency email sent to ${contact.name}`);
              } catch (sendErr) { logger.error(`[onRespondentMessage] Email alert failed:`, sendErr); }
            }
          }
        } catch (alertErr) { logger.error("[onRespondentMessage] Emergency alert error:", alertErr); }

        return;
      }

      // ── Keyword auto-reply (RTSChat "Manychat Plus") ──
      // Reactive-only: reply to an inbound message with a template, then STOP.
      // Runs BEFORE the AI so a matched keyword never spends an AI session.
      {
        const autoRules = Array.isArray(aiConfig.autoReplyRules) ? aiConfig.autoReplyRules : [];
        if (autoRules.length > 0) {
          const hit = matchAutoReply(message.content ?? "", autoRules);
          if (hit && hit.response.trim()) {
            const firedLog = (ticket.autoReplyFired ?? {}) as Record<string, number>;
            if (autoReplyAllowed(hit.ruleId, firedLog)) {
              // Send the template reply (onMessageCreated delivers it to the channel)
              await db.collection(`tickets/${ticketId}/messages`).add({
                senderId: "ai_assistant", senderName: "AI Assistant", senderRole: "ai",
                content: hit.response.trim(), isInternal: false, aiGenerated: true,
                autoReply: true, autoReplyRuleId: hit.ruleId,
                createdAt: admin.firestore.FieldValue.serverTimestamp(),
              });
              // Record that this rule fired (dedup window) + a dashboard note
              await db.doc(`tickets/${ticketId}`).update({
                [`autoReplyFired.${hit.ruleId}`]: Date.now(),
                handledBy: "auto_reply",
                updatedAt: admin.firestore.FieldValue.serverTimestamp(),
              });
              await db.collection(`tickets/${ticketId}/messages`).add({
                senderId: "system", senderName: "System", senderRole: "system", isInternal: true,
                content: `⚡ Auto-reply sent (${hit.label}: "${hit.keyword}"). AI was not used.`,
                createdAt: admin.firestore.FieldValue.serverTimestamp(),
              });
              logger.info(`[onRespondentMessage] Auto-reply fired: ${hit.label} ("${hit.keyword}") ticket ${ticketId}`);
              return; // STOP — do not call AI
            }
            // within dedup window: fall through to AI so the person still gets a response
          }
        }
      }

      // ── Call AI API ──
      if (!creds) { logger.info("[onRespondentMessage] AI not available for this org (plan/key)"); return; }

      // Reserve a reply in this ticket's AI session (opens & counts a new session when needed)
      const claim = await claimAiReply(orgId, ticketId, channel, creds);
      if (!claim.ok) {
        if (claim.reason === "quota") {
          if (ticket.aiQuotaNoted !== monthKey()) {
            await db.collection(`tickets/${ticketId}/messages`).add({
              senderId: "system", senderName: "System", senderRole: "system", isInternal: true,
              content: `AI paused: this month's ${claim.limit} AI sessions are used up. Please reply manually. Upgrade in Billing to keep the AI answering.`,
              createdAt: admin.firestore.FieldValue.serverTimestamp(),
            });
            await db.doc(`tickets/${ticketId}`).update({ aiQuotaNoted: monthKey() });
          }
          await maybeSendQuotaAlert(orgId, claim.used, claim.limit);
          logger.info(`[onRespondentMessage] AI quota reached for ${orgId} (${claim.used}/${claim.limit})`);
          return;
        }
        // reply_cap: hand over to a person, once
        await db.collection(`tickets/${ticketId}/messages`).add({
          senderId: "ai_assistant", senderName: "AI Assistant", senderRole: "ai", aiGenerated: true, isInternal: false,
          content: "Thank you for sharing all of this with us. A member of our care team will continue this conversation with you personally. 🙏",
          createdAt: admin.firestore.FieldValue.serverTimestamp(),
        });
        await db.collection(`tickets/${ticketId}/messages`).add({
          senderId: "system", senderName: "System", senderRole: "system", isInternal: true,
          content: `AI handed this conversation to the team after ${MAX_AI_REPLIES_PER_SESSION} replies in one session. Please continue personally.`,
          createdAt: admin.firestore.FieldValue.serverTimestamp(),
        });
        await db.doc(`tickets/${ticketId}`).update({ handledBy: "human", updatedAt: admin.firestore.FieldValue.serverTimestamp() });
        return;
      }

      const messagesSnap = await db.collection(`tickets/${ticketId}/messages`)
        .orderBy("createdAt", "desc").limit(10).get();
      const history = messagesSnap.docs.reverse()
        .filter((d) => !d.data().isInternal)
        .map((d) => {
          const m = d.data();
          return { role: m.senderRole === "respondent" ? "user" as const : "assistant" as const, content: m.content ?? "" };
        });

      const isWhatsApp = channel.startsWith("whatsapp");
      const channelHint = isWhatsApp
        ? "\n\nThis conversation is on WhatsApp, where each message is billed: answer in ONE short message (under about 600 characters)."
        : "";

      let aiReply = "";
      try {
        aiReply = await callModel(creds, systemPrompt + channelHint, history, { maxTokens: isWhatsApp ? 300 : 500 });
      } catch (aiErr) {
        logger.error("[onRespondentMessage] AI call failed:", aiErr);
        if (claim.newSession) await refundAiSession(orgId, ticketId);
        return;
      }
      if (!aiReply.trim() && claim.newSession) await refundAiSession(orgId, ticketId);
      if (claim.newSession && !creds.byok) await maybeSendQuotaAlert(orgId, claim.used, claim.limit);

      if (!aiReply.trim()) { logger.warn("[onRespondentMessage] AI returned empty reply"); return; }

      await db.collection(`tickets/${ticketId}/messages`).add({
        senderId: "ai_assistant", senderName: "AI Assistant", senderRole: "ai",
        content: aiReply.trim(), isInternal: false, aiGenerated: true,
        createdAt: admin.firestore.FieldValue.serverTimestamp(),
      });

      await db.doc(`tickets/${ticketId}`).update({
        handledBy: "ai",
        updatedAt: admin.firestore.FieldValue.serverTimestamp(),
      });

      try {
        await db.doc(`organizations/${orgId}`).update({ "channelConfig.last_ai_reply": aiReply.trim() });
      } catch (e) { /* non-critical */ }

      logger.info(`[onRespondentMessage] AI replied to ticket ${ticketId}`);

      // Data extraction
      try {
        const respondentMessagesCount = history.filter((m) => m.role === "user").length;
        if (respondentMessagesCount >= 2 && respondentMessagesCount % 2 === 0) {
          if (creds.provider === "openai") await extractRespondentData(ticketId, ticket.respondentId, history, creds.apiKey, creds.model);
        }
      } catch (extractErr) {
        logger.error("[onRespondentMessage] Data extraction failed:", extractErr);
      }
    } catch (err) {
      logger.error("[onRespondentMessage] Error:", err);
    }
  }
);

// ────────────────────────────────────────────────────────────────────────────
// Extract respondent data from conversation using AI
// ────────────────────────────────────────────────────────────────────────────
async function extractRespondentData(
  ticketId: string,
  respondentId: string,
  history: Array<{ role: string; content: string }>,
  apiKey: string,
  model: string
): Promise<void> {
  const db = getDb();

  const respondentDoc = await db.doc(`respondents/${respondentId}`).get();
  if (!respondentDoc.exists) return;
  const respondent = respondentDoc.data()!;

  const needsExtraction = {
    fullName: !respondent.fullName || respondent.fullName.startsWith("+") || respondent.fullName.startsWith("Facebook User") || respondent.fullName.startsWith("WhatsApp User") || respondent.fullName.startsWith("Instagram User"),
    city: !respondent.city,
    age: !respondent.age,
    programSource: !respondent.programSource,
    problemCategories: !respondent.problemCategories || respondent.problemCategories.length === 0,
  };

  if (!Object.values(needsExtraction).some((v) => v)) return;

  const conversationText = history.map((m) => `${m.role === "user" ? "User" : "Counselor"}: ${m.content}`).join("\n");

  const extractionPrompt = `Analyze this conversation and extract information about the user. Return ONLY a valid JSON object with these fields (use null if not mentioned):

{
  "fullName": "user's full name or null",
  "city": "city of residence or null",
  "age": number or null,
  "programSource": "how user found the ministry (TV, YouTube, Instagram, Facebook, friend, website, etc.) or null",
  "problemCategories": ["array of problem keywords like: illness, family, financial, marriage, grief, anxiety, depression, addiction, spiritual_question, salvation, counseling, prayer_request"]
}

IMPORTANT:
- Return ONLY the JSON object, no markdown, no explanation
- Use null for fields that are not clearly mentioned
- For names, only extract if user clearly states their name
- For age, extract numbers only
- For problemCategories, identify key issues the user is facing

Conversation:
${conversationText}`;

  try {
    const response = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: { "Authorization": `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model,
        messages: [
          { role: "system", content: "You are a data extraction assistant. Return only valid JSON." },
          { role: "user", content: extractionPrompt },
        ],
        max_tokens: 300, temperature: 0.1,
        response_format: { type: "json_object" },
      }),
    });

    const result: any = await response.json();
    if (result.error) { logger.error("[extractRespondentData] OpenAI error:", result.error); return; }

    const extractedText = result.choices?.[0]?.message?.content ?? "{}";
    let extracted: any;
    try { extracted = JSON.parse(extractedText); }
    catch { logger.error("[extractRespondentData] Failed to parse JSON:", extractedText); return; }

    const updates: Record<string, any> = {};
    const updatedFields: string[] = [];

    if (needsExtraction.fullName && extracted.fullName && typeof extracted.fullName === "string" && extracted.fullName.trim().length > 0) {
      updates.fullName = extracted.fullName.trim(); updatedFields.push("name");
    }
    if (needsExtraction.city && extracted.city && typeof extracted.city === "string" && extracted.city.trim().length > 0) {
      updates.city = extracted.city.trim(); updatedFields.push("city");
    }
    if (needsExtraction.age && extracted.age && typeof extracted.age === "number" && extracted.age > 0 && extracted.age < 120) {
      updates.age = extracted.age; updatedFields.push("age");
    }
    if (needsExtraction.programSource && extracted.programSource && typeof extracted.programSource === "string" && extracted.programSource.trim().length > 0) {
      updates.programSource = extracted.programSource.trim(); updatedFields.push("source");
    }
    if (needsExtraction.problemCategories && Array.isArray(extracted.problemCategories) && extracted.problemCategories.length > 0) {
      const valid = extracted.problemCategories.filter((c: any) => typeof c === "string" && c.trim().length > 0);
      if (valid.length > 0) { updates.problemCategories = valid; updatedFields.push("categories"); }
    }

    if (Object.keys(updates).length > 0) {
      updates.updatedAt = admin.firestore.FieldValue.serverTimestamp();
      await db.doc(`respondents/${respondentId}`).update(updates);
      await db.collection(`tickets/${ticketId}/messages`).add({
        senderId: "system", senderName: "System", senderRole: "system",
        content: `🤖 Data extracted by AI: ${updatedFields.join(", ")}`,
        isInternal: true, createdAt: admin.firestore.FieldValue.serverTimestamp(),
      });
      logger.info(`[extractRespondentData] Updated ${respondentId}: ${updatedFields.join(", ")}`);
    }
  } catch (err) {
    logger.error("[extractRespondentData] Extraction failed:", err);
  }
}