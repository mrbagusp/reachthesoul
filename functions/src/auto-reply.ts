/**
 * RTS Lite — Keyword Auto-Reply ("Manychat Plus")
 * -------------------------------------------------
 * Reactive-only keyword automation. A respondent sends a message; if it
 * matches a keyword rule, we reply with a template and STOP (AI does not run).
 * If the person replies again, normal AI handling takes over.
 *
 * Meta-safe by design: this only ever REPLIES to an inbound message inside the
 * 24h window. It never initiates, never broadcasts, never comment-to-DMs.
 *
 * Concept borrowed from CBNChat (keyword + match mode). Logic built fresh on
 * RTS's existing message pipeline — no code copied, one shared data structure.
 */

// ── Types ────────────────────────────────────────────────────────────────────
export type KeywordMatchMode = "contains" | "exact" | "starts_with";

export interface AutoReplyRule {
  id: string;                 // stable id (for dedup + editing)
  enabled: boolean;
  label: string;              // e.g. "Prayer request"
  keywords: string[];         // e.g. ["doa", "pray", "prayer"]
  match: KeywordMatchMode;    // how each keyword is compared
  response: string;           // the template text sent back
}

export interface AutoReplyMatch {
  ruleId: string;
  label: string;
  keyword: string;            // the keyword that hit (for logging)
  response: string;
}

// ── Matching ─────────────────────────────────────────────────────────────────
// Normalize once; matching is case-insensitive and trims surrounding space.
function norm(s: string): string {
  return (s ?? "").trim().toLowerCase();
}

/** Does a single keyword hit the text under the given mode? */
export function keywordMatches(text: string, keyword: string, mode: KeywordMatchMode): boolean {
  const t = norm(text);
  const kw = norm(keyword);
  if (!kw || !t) return false;
  switch (mode) {
    case "exact":       return t === kw;
    case "starts_with": return t.startsWith(kw);
    case "contains":
    default:            return t.includes(kw);
  }
}

/**
 * Return the FIRST matching rule (rules are evaluated in array order, so the
 * church controls priority by ordering). Only enabled rules are considered.
 * Returns null when nothing matches — caller then falls through to AI.
 */
export function matchAutoReply(text: string, rules: AutoReplyRule[]): AutoReplyMatch | null {
  for (const rule of rules ?? []) {
    if (!rule?.enabled) continue;
    for (const kw of rule.keywords ?? []) {
      if (keywordMatches(text, kw, rule.match ?? "contains")) {
        return { ruleId: rule.id, label: rule.label ?? rule.id, keyword: kw, response: rule.response ?? "" };
      }
    }
  }
  return null;
}

// ── Dedup: one auto-reply per rule per ticket, within a window ───────────────
// Prevents loops / spam if the same keyword appears repeatedly in a thread.
// We record fired rule ids on the ticket; caller passes what's already fired.
const AUTO_REPLY_WINDOW_MS = 6 * 60 * 60 * 1000; // 6h: same rule won't re-fire within this window

export function autoReplyAllowed(
  ruleId: string,
  firedLog: Record<string, number> | undefined,
  now = Date.now(),
): boolean {
  const last = firedLog?.[ruleId];
  if (!last) return true;
  return now - last > AUTO_REPLY_WINDOW_MS;
}

// ── Plan gating (plan-name agnostic) ─────────────────────────────────────────
// Max number of ENABLED rules allowed per plan. Keyed loosely so it keeps
// working whether the org uses lite_free/lite_pro/… or the legacy free/starter/…
// Adjust these numbers once the final plan naming is settled.
export const AUTO_REPLY_RULE_CAP: Record<string, number> = {
  // Lite naming
  lite_free: 5,
  lite_pro: Infinity,
  lite_ministry: Infinity,
  // Legacy / Full naming (all effectively unlimited at Full tier)
  free: 5,
  starter: Infinity,
  growth: Infinity,
  enterprise: Infinity,
  full: Infinity,
};

export function ruleCapForPlan(plan: string | undefined): number {
  return AUTO_REPLY_RULE_CAP[plan ?? "free"] ?? 5;
}
