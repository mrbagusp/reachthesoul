"use client";
/**
 * RTSChat — Keyword Auto-Reply settings
 * Path: app/dashboard/admin/auto-reply/page.tsx
 *
 * Lets a church define keyword rules that reply with a template, then STOP
 * (AI does not run). Reactive-only, Meta-safe. Saves via the saveAutoReplyRules
 * callable, which enforces the per-plan rule cap.
 *
 * Style mirrors app/dashboard/admin/ai-settings/page.tsx so it feels native.
 */
import { useEffect, useState } from "react";
import { Zap, Plus, Trash2, Save, ChevronDown, ChevronRight, Info, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useOrgStore } from "@/store/org-store";
import { callFn, errMsg } from "@/lib/ai-client";
import { cn } from "@/lib/utils";

type MatchMode = "contains" | "exact" | "starts_with";

interface Rule {
  id: string;
  enabled: boolean;
  label: string;
  keywords: string[];
  match: MatchMode;
  response: string;
}

// Rule cap per plan — keep in sync with auto-reply.ts AUTO_REPLY_RULE_CAP
const CAP: Record<string, number> = {
  free: 5,
  rtschat_pro: Infinity, rtschat_ministry: Infinity,
  starter: Infinity, growth: Infinity, enterprise: Infinity,
};

const MATCH_LABEL: Record<MatchMode, string> = {
  contains: "Contains word",
  exact: "Exact match",
  starts_with: "Starts with",
};

function newRule(overrides: Partial<Rule> = {}): Rule {
  return {
    id: `rule_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    enabled: true,
    label: "",
    keywords: [],
    match: "contains",
    response: "",
    ...overrides,
  };
}

// Ready-to-use example rules so users don't start from a blank page.
// These are the "certain answers" that don't need AI — instant & free.
function exampleRules(): Rule[] {
  return [
    newRule({
      label: "Service schedule",
      keywords: ["schedule", "service", "service time", "what time"],
      match: "contains",
      response: "Hello! 🙏 Our service times:\nSunday: 8:00 AM & 5:00 PM\nWednesday (prayer): 7:00 PM\n\nSee you at church!",
    }),
    newRule({
      label: "Location / address",
      keywords: ["location", "address", "where", "maps"],
      match: "contains",
      response: "Our location: [your church address]\nGoogle Maps: [your maps link]\n\nWe look forward to welcoming you 🙏",
    }),
    newRule({
      label: "Prayer request",
      keywords: ["pray", "prayer", "pray for me"],
      match: "contains",
      response: "Thank you for reaching out 🙏 Our prayer team will pray for you and follow up soon. You are not alone.",
    }),
  ];
}

export default function AutoReplyPage() {
  const orgId = useOrgStore((s) => s.activeOrg?.orgId ?? "");
  const plan = (useOrgStore((s) => s.activeOrg?.plan) ?? "free") as string;
  const cap = CAP[plan] ?? 5;

  const [rules, setRules] = useState<Rule[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [expanded, setExpanded] = useState<string | null>(null);
  const [newKw, setNewKw] = useState<Record<string, string>>({});

  // Load existing rules from aiConfig.autoReplyRules
  useEffect(() => {
    if (!orgId) return;
    (async () => {
      try {
        const [{ doc, getDoc }, { db }] = await Promise.all([
          import("firebase/firestore"),
          import("@/lib/firebase"),
        ]);
        const snap = await getDoc(doc(db, "organizations", orgId));
        const data = snap.data()?.aiConfig?.autoReplyRules;
        if (Array.isArray(data)) setRules(data as Rule[]);
      } catch (e) {
        setError(errMsg(e));
      } finally {
        setLoading(false);
      }
    })();
  }, [orgId]);

  const enabledCount = rules.filter((r) => r.enabled).length;
  const atCap = enabledCount >= cap;

  const addRule = () => {
    const r = newRule();
    setRules((prev) => [...prev, r]);
    setExpanded(r.id);
  };

  const patchRule = (id: string, patch: Partial<Rule>) =>
    setRules((prev) => prev.map((r) => (r.id === id ? { ...r, ...patch } : r)));

  const removeRule = (id: string) =>
    setRules((prev) => prev.filter((r) => r.id !== id));

  const addKeyword = (id: string) => {
    const kw = (newKw[id] ?? "").trim().toLowerCase();
    if (!kw) return;
    setRules((prev) =>
      prev.map((r) =>
        r.id === id && !r.keywords.includes(kw)
          ? { ...r, keywords: [...r.keywords, kw] }
          : r
      )
    );
    setNewKw((m) => ({ ...m, [id]: "" }));
  };

  const removeKeyword = (id: string, kw: string) =>
    setRules((prev) =>
      prev.map((r) =>
        r.id === id ? { ...r, keywords: r.keywords.filter((k) => k !== kw) } : r
      )
    );

  const addExamples = () => {
    const toAdd = exampleRules();
    setRules((prev) => [...prev, ...toAdd]);
    setExpanded(toAdd[0]?.id ?? null);
  };

  const handleSave = async () => {
    setSaving(true);
    setError(null);
    setSaved(false);
    try {
      await callFn("saveAutoReplyRules", { orgId, rules });
      setSaved(true);
      setTimeout(() => setSaved(false), 2500);
    } catch (e) {
      setError(errMsg(e));
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="flex flex-col items-center gap-3">
          <div className="w-6 h-6 border-2 border-primary/20 border-t-primary rounded-full animate-spin" />
          <p className="text-xs text-muted-foreground">Loading auto-reply...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6 p-4">
      {/* Header */}
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold flex items-center gap-2">
            <Zap size={20} className="text-primary" /> Keyword Replies
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Instant answers for predictable questions — no AI needed.
          </p>
        </div>
        <Button onClick={handleSave} disabled={saving}>
          <Save size={16} className="mr-1.5" />
          {saving ? "Saving..." : saved ? "Saved ✓" : "Save"}
        </Button>
      </div>

      {/* Explainer: how this relates to AI */}
      <div className="flex gap-3 rounded-lg border border-sky-200 bg-sky-50 p-3.5 text-sm">
        <Info size={18} className="shrink-0 text-sky-600 mt-0.5" />
        <div className="text-sky-900/80 space-y-1.5">
          <p>
            <strong>AI already replies to every DM automatically</strong> — day and night,
            even at 2 AM, with escalation to your pastoral team when needed. You don&apos;t
            need to set up anything here for that.
          </p>
          <p>
            This page is <strong>optional</strong>: use it only for questions whose answer
            is <em>always the same</em> (service times, location, sign-up link). Keywords get
            an instant fixed reply, saving AI usage. If no keyword matches, the AI answers
            as usual.
          </p>
        </div>
      </div>

      {/* Plan cap notice */}
      <div className="text-xs text-muted-foreground">
        {cap === Infinity
          ? `${enabledCount} active rules · unlimited on this plan`
          : `${enabledCount} / ${cap} active rules on the ${plan} plan`}
      </div>

      {error && (
        <div className="text-sm text-destructive bg-destructive/10 rounded-md p-3">
          {error}
        </div>
      )}

      {/* Empty state — offer ready-made examples */}
      {rules.length === 0 && (
        <div className="rounded-lg border border-dashed border-muted-foreground/30 p-6 text-center space-y-3">
          <p className="text-sm text-muted-foreground">
            No rules yet. That&apos;s fine — AI still replies to every DM.
            <br />
            Want a quick start? Use ready-made examples (service times, location, prayer).
          </p>
          <Button variant="outline" size="sm" onClick={addExamples}>
            <Sparkles size={14} className="mr-1.5" /> Use 3 example rules
          </Button>
        </div>
      )}

      {/* Rules */}
      <div className="space-y-3">
        {rules.map((rule) => {
          const open = expanded === rule.id;
          return (
            <Card key={rule.id} className={cn(!rule.enabled && "opacity-60")}>
              <CardHeader
                className="cursor-pointer flex-row items-center justify-between py-3"
                onClick={() => setExpanded(open ? null : rule.id)}
              >
                <CardTitle className="text-sm flex items-center gap-2">
                  {open ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                  {rule.label || "Rule tanpa nama"}
                  <span className="text-xs font-normal text-muted-foreground">
                    · {rule.keywords.length} kata · {MATCH_LABEL[rule.match]}
                  </span>
                </CardTitle>
                <input
                  type="checkbox"
                  checked={rule.enabled}
                  onClick={(e) => e.stopPropagation()}
                  onChange={(e) => patchRule(rule.id, { enabled: e.target.checked })}
                  className="h-4 w-4"
                />
              </CardHeader>

              {open && (
                <CardContent className="space-y-4 pt-0">
                  {/* Label */}
                  <div>
                    <label className="text-xs font-medium">Rule name</label>
                    <Input
                      value={rule.label}
                      placeholder="e.g. Prayer request"
                      onChange={(e) => patchRule(rule.id, { label: e.target.value })}
                    />
                  </div>

                  {/* Match mode */}
                  <div>
                    <label className="text-xs font-medium">Match type</label>
                    <Select
                      value={rule.match}
                      onValueChange={(v) => patchRule(rule.id, { match: v as MatchMode })}
                    >
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="contains">Contains word (recommended)</SelectItem>
                        <SelectItem value="exact">Exact match</SelectItem>
                        <SelectItem value="starts_with">Starts with</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  {/* Keywords */}
                  <div>
                    <label className="text-xs font-medium">Keywords</label>
                    <div className="flex flex-wrap gap-1.5 mb-2">
                      {rule.keywords.map((kw) => (
                        <span
                          key={kw}
                          className="inline-flex items-center gap-1 text-xs bg-muted rounded-full px-2 py-0.5"
                        >
                          {kw}
                          <button
                            onClick={() => removeKeyword(rule.id, kw)}
                            className="text-muted-foreground hover:text-destructive"
                          >
                            <Trash2 size={10} />
                          </button>
                        </span>
                      ))}
                      {rule.keywords.length === 0 && (
                        <span className="text-xs text-muted-foreground">No keywords yet</span>
                      )}
                    </div>
                    <div className="flex gap-2">
                      <Input
                        value={newKw[rule.id] ?? ""}
                        placeholder="e.g. pray, prayer"
                        onChange={(e) => setNewKw((m) => ({ ...m, [rule.id]: e.target.value }))}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") { e.preventDefault(); addKeyword(rule.id); }
                        }}
                      />
                      <Button variant="outline" size="sm" onClick={() => addKeyword(rule.id)}>
                        <Plus size={14} />
                      </Button>
                    </div>
                  </div>

                  {/* Response template */}
                  <div>
                    <label className="text-xs font-medium">Auto-reply message</label>
                    <Textarea
                      value={rule.response}
                      rows={3}
                      placeholder="Thank you for reaching out. Our prayer team will contact you soon 🙏"
                      onChange={(e) => patchRule(rule.id, { response: e.target.value })}
                    />
                  </div>

                  {/* Delete rule */}
                  <div className="flex justify-end">
                    <Button
                      variant="ghost"
                      size="sm"
                      className="text-destructive"
                      onClick={() => removeRule(rule.id)}
                    >
                      <Trash2 size={14} className="mr-1" /> Delete rule
                    </Button>
                  </div>
                </CardContent>
              )}
            </Card>
          );
        })}
      </div>

      {/* Add rule */}
      <Button
        variant="outline"
        className="w-full"
        onClick={addRule}
        disabled={atCap}
        title={atCap ? "Plan rule limit reached — upgrade to add more" : ""}
      >
        <Plus size={16} className="mr-1.5" />
        {atCap ? `${cap}-rule limit reached — upgrade to add more` : "Add rule"}
      </Button>
    </div>
  );
}
