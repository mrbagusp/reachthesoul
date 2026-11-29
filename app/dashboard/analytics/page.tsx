"use client";
/**
 * RTSChat — Simple Analytics
 * Path: app/dashboard/analytics/page.tsx
 *
 * Lightweight analytics available to RTSChat (and CRM) plans — NOT gated behind
 * crmAccess. Shows: total contacts, new vs returning respondents, per-platform
 * breakdown, for a chosen period, with Excel/CSV export.
 *
 * Data comes from the existing respondents + tickets hooks (no new queries).
 */
import { useMemo, useState } from "react";
import { Users, UserPlus, Repeat, BarChart3, Download, FileSpreadsheet } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { useRespondents } from "@/hooks/use-firestore-respondents";
import { useTickets } from "@/hooks/use-firestore-tickets";

type Period = "7d" | "30d" | "90d" | "mtd" | "all";

const PERIOD_LABEL: Record<Period, string> = {
  "7d": "Last 7 days",
  "30d": "Last 30 days",
  "90d": "Last 90 days",
  "mtd": "This month",
  "all": "All time",
};

function periodStart(p: Period): number {
  const now = new Date();
  switch (p) {
    case "7d":  return now.getTime() - 7 * 864e5;
    case "30d": return now.getTime() - 30 * 864e5;
    case "90d": return now.getTime() - 90 * 864e5;
    case "mtd": return new Date(now.getFullYear(), now.getMonth(), 1).getTime();
    case "all": return 0;
  }
}

function ts(iso?: string): number {
  if (!iso) return 0;
  const t = new Date(iso).getTime();
  return isNaN(t) ? 0 : t;
}

export default function AnalyticsPage() {
  const { respondents, loading: rLoading } = useRespondents();
  const { tickets, loading: tLoading } = useTickets();
  const [period, setPeriod] = useState<Period>("30d");

  const loading = rLoading || tLoading;
  const start = periodStart(period);

  const stats = useMemo(() => {
    // Respondents who had activity in the period: created in period, OR have a ticket in period
    const ticketsInPeriod = tickets.filter((t) => ts(t.createdAt) >= start);
    const respWithTicketInPeriod = new Set(ticketsInPeriod.map((t) => t.respondentId));

    const activeRespondents = respondents.filter(
      (r) => ts(r.createdAt) >= start || respWithTicketInPeriod.has(r.respondentId)
    );

    const newCount = activeRespondents.filter((r) => ts(r.createdAt) >= start).length;
    const returningCount = activeRespondents.length - newCount;

    // Per platform (by lead source name; fall back to "Other")
    const byPlatform: Record<string, number> = {};
    for (const r of activeRespondents) {
      const key = (r.leadSourceName ?? "Other").trim() || "Other";
      byPlatform[key] = (byPlatform[key] ?? 0) + 1;
    }
    const platformRows = Object.entries(byPlatform)
      .map(([platform, count]) => ({ platform, count }))
      .sort((a, b) => b.count - a.count);

    return {
      total: activeRespondents.length,
      newCount,
      returningCount,
      totalTickets: ticketsInPeriod.length,
      platformRows,
    };
  }, [respondents, tickets, start]);

  const exportExcel = async () => {
    const XLSX = await import("xlsx");
    const wb = XLSX.utils.book_new();

    // Summary sheet
    const summary = [
      { Metric: "Period", Value: PERIOD_LABEL[period] },
      { Metric: "Total contacts", Value: stats.total },
      { Metric: "New respondents", Value: stats.newCount },
      { Metric: "Returning respondents", Value: stats.returningCount },
      { Metric: "Total conversations (tickets)", Value: stats.totalTickets },
    ];
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(summary), "Summary");

    // Per-platform sheet
    const platform = stats.platformRows.map((r) => ({ Platform: r.platform, Contacts: r.count }));
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(platform.length ? platform : [{ Platform: "—", Contacts: 0 }]), "By Platform");

    XLSX.writeFile(wb, `rtschat-analytics-${period}-${new Date().toISOString().slice(0, 10)}.xlsx`);
  };

  const exportCSV = () => {
    const lines = [
      ["Metric", "Value"],
      ["Period", PERIOD_LABEL[period]],
      ["Total contacts", String(stats.total)],
      ["New respondents", String(stats.newCount)],
      ["Returning respondents", String(stats.returningCount)],
      ["Total conversations", String(stats.totalTickets)],
      [],
      ["Platform", "Contacts"],
      ...stats.platformRows.map((r) => [r.platform, String(r.count)]),
    ];
    const csv = lines.map((row) => row.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `rtschat-analytics-${period}-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const maxPlatform = stats.platformRows[0]?.count ?? 1;

  return (
    <div className="max-w-4xl mx-auto space-y-6 p-4">
      {/* Header */}
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-xl font-semibold flex items-center gap-2">
            <BarChart3 size={20} className="text-primary" /> Analytics
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            A simple overview of who is reaching your ministry.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Select value={period} onValueChange={(v) => setPeriod(v as Period)}>
            <SelectTrigger className="w-[150px] h-9"><SelectValue /></SelectTrigger>
            <SelectContent>
              {(Object.keys(PERIOD_LABEL) as Period[]).map((p) => (
                <SelectItem key={p} value={p}>{PERIOD_LABEL[p]}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button variant="outline" size="sm" onClick={exportCSV} className="h-9 gap-1.5">
            <Download size={14} /> CSV
          </Button>
          <Button variant="outline" size="sm" onClick={exportExcel} className="h-9 gap-1.5">
            <FileSpreadsheet size={14} /> Excel
          </Button>
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-20">
          <div className="w-6 h-6 border-2 border-primary/20 border-t-primary rounded-full animate-spin" />
        </div>
      ) : (
        <>
          {/* Metric cards */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <MetricCard icon={<Users size={16} />} label="Total contacts" value={stats.total} accent="text-sky-600" />
            <MetricCard icon={<UserPlus size={16} />} label="New" value={stats.newCount} accent="text-emerald-600" />
            <MetricCard icon={<Repeat size={16} />} label="Returning" value={stats.returningCount} accent="text-violet-600" />
            <MetricCard icon={<BarChart3 size={16} />} label="Conversations" value={stats.totalTickets} accent="text-amber-600" />
          </div>

          {/* Per platform */}
          <Card>
            <CardContent className="pt-5">
              <h2 className="text-sm font-semibold mb-3">Contacts by platform</h2>
              {stats.platformRows.length === 0 ? (
                <p className="text-sm text-muted-foreground">No contacts in this period yet.</p>
              ) : (
                <div className="space-y-2.5">
                  {stats.platformRows.map((r) => (
                    <div key={r.platform} className="flex items-center gap-3">
                      <span className="w-32 shrink-0 text-xs text-muted-foreground truncate">{r.platform}</span>
                      <div className="flex-1 h-5 rounded bg-muted/40 overflow-hidden">
                        <div
                          className="h-full bg-primary/70 rounded"
                          style={{ width: `${Math.max(4, (r.count / maxPlatform) * 100)}%` }}
                        />
                      </div>
                      <span className="w-10 shrink-0 text-right text-xs font-medium">{r.count}</span>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          <p className="text-xs text-muted-foreground">
            New = first contacted in this period. Returning = contacted before the period but
            active again within it. Platform is based on each contact&apos;s lead source.
          </p>
        </>
      )}
    </div>
  );
}

function MetricCard({ icon, label, value, accent }: { icon: React.ReactNode; label: string; value: number; accent: string }) {
  return (
    <Card>
      <CardContent className="pt-5">
        <div className={`flex items-center gap-1.5 text-xs text-muted-foreground mb-1 ${accent}`}>
          {icon}
        </div>
        <p className="text-2xl font-bold">{value.toLocaleString()}</p>
        <p className="text-xs text-muted-foreground mt-0.5">{label}</p>
      </CardContent>
    </Card>
  );
}
