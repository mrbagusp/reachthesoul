"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Mail,
  LayoutDashboard, Users, Ticket, MessageSquare,
  BarChart2, Settings, Tag, Globe, CheckCircle2, ListOrdered,
  ChevronDown, UserCog, LogOut, Plug, CircleUser, X, CalendarDays, Bot, PhoneCall, CreditCard, Shield, Tv2, Rocket, Zap,
} from "lucide-react";
import { cn } from "@/lib/utils";
import type { UserRole, PlanTier } from "@/types";
import { isFeatureAvailable } from "@/lib/plans";
import type { FeatureKey } from "@/lib/plans";
import { Lock } from "lucide-react";
import { useState, useEffect } from "react";
import { PresenceDot } from "@/components/presence/PresenceDot";
import { usePresenceStore } from "@/store/presence-store";
import { useCallStore } from "@/store/call-store";
import { Share2 } from "lucide-react";  // or Globe
import { useOrgStore } from "@/store/org-store";
import { useAuthStore } from "@/store/auth-store";
import { OrgSwitcher } from "@/components/layout/OrgSwitcher";

type NavGroup = "chat" | "premium";

interface NavItem {
  label: string;
  href: string;
  icon: React.ElementType;
  roles: UserRole[];
  group?: NavGroup;          // which dashboard menu this belongs to (RTSChat / RTSPremium)
  gate?: FeatureKey;         // if set, locked (padlock + /locked page) when plan lacks this feature
  children?: { label: string; href: string; icon: React.ElementType }[];
}

const navItems: NavItem[] = [
  { label: "How to Start", href: "/dashboard/start", icon: Rocket, roles: ["supervisor", "admin"] },
  { label: "Overview", href: "/dashboard", icon: LayoutDashboard, roles: ["agent", "supervisor", "admin"] },
  // ── RTSChat ──
  { label: "Auto-Reply", href: "/dashboard/admin/auto-reply", icon: Zap, roles: ["supervisor", "admin"], group: "chat" },
  { label: "Social Accounts", href: "/dashboard/admin/social-accounts", icon: Share2, roles: ["supervisor", "admin"], group: "chat" },
  { label: "Chat Widget", href: "/dashboard/admin/widget", icon: MessageSquare, roles: ["supervisor", "admin"], group: "chat" },
  { label: "AI Settings", href: "/dashboard/admin/ai-settings", icon: Bot, roles: ["supervisor", "admin"], group: "chat" },
  // ── RTSPremium (CRM) ──
  { label: "Respondents", href: "/dashboard/respondents", icon: Users, roles: ["agent", "supervisor", "admin"], group: "premium", gate: "crmAccess" },
  { label: "Tickets", href: "/dashboard/tickets", icon: Ticket, roles: ["agent", "supervisor", "admin"], group: "premium", gate: "crmAccess" },
  { label: "Calls",        href: "/dashboard/calls",        icon: PhoneCall,     roles: ["agent", "supervisor", "admin"], group: "premium", gate: "crmAccess" },
  { label: "Schedule",     href: "/dashboard/schedule",     icon: CalendarDays,  roles: ["agent", "supervisor", "admin"], group: "premium", gate: "crmAccess" },
  { label: "Team",     href: "/dashboard/team",     icon: Users,        roles: ["agent", "supervisor", "admin"], group: "premium", gate: "crmAccess" },
  { label: "Reports",  href: "/dashboard/reports",  icon: BarChart2,    roles: ["supervisor", "admin"], group: "premium", gate: "crmAccess" },
  // ── Shared ──
  { label: "Billing",  href: "/dashboard/billing",  icon: CreditCard,   roles: ["admin"] },
  {
    label: "Admin", href: "/dashboard/admin", icon: Settings, roles: ["admin"],
    children: [
      { label: "Users", href: "/dashboard/admin/users", icon: UserCog },
      { label: "Categories", href: "/dashboard/admin/categories", icon: Tag },
      { label: "Lead Sources", href: "/dashboard/admin/lead-sources", icon: Globe },
      { label: "Program Sources", href: "/dashboard/admin/program-sources", icon: Tv2 },
      { label: "Outcomes", href: "/dashboard/admin/outcomes", icon: CheckCircle2 },
      { label: "Progress Steps", href: "/dashboard/admin/progress-steps", icon: ListOrdered },
      { label: "Integrations", href: "/dashboard/admin/integrations",    icon: Plug },
      { label: "Social Accounts", href: "/dashboard/admin/social-accounts", icon: Share2 },
      { label: "WhatsApp Templates", href: "/dashboard/admin/whatsapp-templates", icon: MessageSquare },
      { label: "Chat Widget",  href: "/dashboard/admin/widget",          icon: MessageSquare },
      { label: "Email Inbox",  href: "/dashboard/admin/email",           icon: Mail },
      { label: "Auto-Reply",   href: "/dashboard/admin/auto-reply",     icon: Zap },
      { label: "AI Settings",  href: "/dashboard/admin/ai-settings",    icon: Bot },
      { label: "Call Settings", href: "/dashboard/admin/call-settings", icon: PhoneCall },
    ],
  },
];

interface SidebarProps {
  role:       UserRole;
  userName:   string;
  onLogout:   () => void;
  mobileOpen: boolean;
  onMobileClose: () => void;
}

export function Sidebar({ role, userName, onLogout, mobileOpen, onMobileClose }: SidebarProps) {
  const pathname    = usePathname();
  const isInAdmin   = pathname.startsWith("/dashboard/admin");
  const [adminOpen, setAdminOpen] = useState(true);
  const { getOnlineCount, initialized } = usePresenceStore();
  const onlineCount  = initialized ? getOnlineCount() : 0;
  const { missedCount } = useCallStore();
  const activeOrg = useOrgStore((s) => s.activeOrg);
  const isPlatformAdmin = useAuthStore((s) => s.currentUser?.isPlatformAdmin ?? false);

  // Close mobile drawer on route change
  useEffect(() => { onMobileClose(); }, [pathname]);

  // Always open admin accordion when navigating to an admin page
  useEffect(() => { if (isInAdmin) setAdminOpen(true); }, [isInAdmin]);

  const visibleItems = navItems.filter((item) => item.roles.includes(role));
  const plan = (activeOrg?.plan ?? "free") as PlanTier;
  const isPlatformAdminUser = isPlatformAdmin;

  // Is a gated item locked for this plan? (platform admin always unlocked)
  const isLocked = (item: NavItem) =>
    !!item.gate && !isPlatformAdminUser && !isFeatureAvailable(plan, item.gate);

  const isBilling = (i: NavItem) => i.href === "/dashboard/billing";
  const ungrouped = visibleItems.filter((i) => !i.group && !i.children && !isBilling(i));
  const chatItems = visibleItems.filter((i) => i.group === "chat");
  const premiumItems = visibleItems.filter((i) => i.group === "premium");
  const adminItem = visibleItems.find((i) => i.children);
  const sharedItems = visibleItems.filter((i) => isBilling(i));

  // Small uppercase section header between menu groups
  const GroupHeader = ({ label }: { label: string }) => (
    <p className="px-3 pt-4 pb-1 text-[10px] font-semibold uppercase tracking-wider text-sidebar-foreground/40">
      {label}
    </p>
  );

  // Render one nav item (handles: collapsible admin, locked/gated item, normal link + badges)
  const renderItem = (item: NavItem) => {
    const Icon = item.icon;
    const isActive = item.href === "/dashboard" ? pathname === "/dashboard" : (pathname === item.href || pathname.startsWith(item.href + "/"));
    const hasChildren = item.children && item.children.length > 0;

    if (hasChildren) {
      return (
        <div key={item.href}>
          <button
            onClick={() => setAdminOpen((o) => !o)}
            className={cn(
              "w-full flex items-center justify-between gap-2.5 px-3 py-2 rounded-md text-sm transition-colors",
              isActive
                ? "bg-sidebar-accent text-white"
                : "text-sidebar-foreground/70 hover:bg-sidebar-accent hover:text-white"
            )}
          >
            <span className="flex items-center gap-2.5">
              <Icon size={15} />
              <span>{item.label}</span>
            </span>
            <ChevronDown size={13} className={cn("transition-transform", adminOpen && "rotate-180")} />
          </button>
          {adminOpen && (
            <div className="mt-0.5 ml-4 flex flex-col gap-0.5">
              {item.children!.map((child) => {
                const CIcon = child.icon;
                const childActive = pathname === child.href;
                return (
                  <Link
                    key={child.href}
                    href={child.href}
                    className={cn(
                      "flex items-center gap-2.5 px-3 py-1.5 rounded-md text-xs transition-colors",
                      childActive
                        ? "bg-sidebar-primary/20 text-white"
                        : "text-sidebar-foreground/60 hover:bg-sidebar-accent hover:text-white"
                    )}
                  >
                    <CIcon size={13} />
                    <span>{child.label}</span>
                  </Link>
                );
              })}
            </div>
          )}
        </div>
      );
    }

    // Locked (gated) item — still clickable, routes to the page which shows the upgrade screen
    const locked = isLocked(item);
    const isTeam  = item.href === "/dashboard/team";
    const isCalls = item.href === "/dashboard/calls";

    return (
      <Link
        key={item.href}
        href={item.href}
        className={cn(
          "flex items-center gap-2.5 px-3 py-2 rounded-md text-sm transition-colors",
          isActive
            ? "bg-sidebar-primary text-white"
            : "text-sidebar-foreground/70 hover:bg-sidebar-accent hover:text-white",
          locked && "opacity-60"
        )}
      >
        <Icon size={15} />
        <span className="flex-1">{item.label}</span>
        {locked ? (
          <Lock size={12} className="text-sidebar-foreground/40" />
        ) : (
          <>
            {isTeam && onlineCount > 0 && (
              <span className="flex items-center gap-1 text-[9px] font-bold px-1.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                {onlineCount}
              </span>
            )}
            {isCalls && missedCount > 0 && (
              <span className="flex items-center justify-center min-w-[16px] h-4 px-1 rounded-full bg-red-500 text-[9px] font-bold text-white">
                {missedCount}
              </span>
            )}
          </>
        )}
      </Link>
    );
  };

  return (
    <>
      {/* Mobile overlay */}
      {mobileOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-40 lg:hidden"
          onClick={onMobileClose}
        />
      )}
    <aside className={cn(
      "flex flex-col w-60 min-h-screen bg-sidebar text-sidebar-foreground border-r border-sidebar-border flex-shrink-0",
      "fixed inset-y-0 left-0 z-50 transition-transform duration-200 lg:static lg:translate-x-0",
      mobileOpen ? "translate-x-0" : "-translate-x-full"
    )}>
      {/* Logo — shows the organization's logo + name when set, else the RTS mark */}
      <div className="flex items-center gap-2.5 px-5 py-5 border-b border-sidebar-border">
        {activeOrg?.logoUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={activeOrg.logoUrl}
            alt={activeOrg.name ?? "Organization logo"}
            className="w-8 h-8 rounded-md object-cover flex-shrink-0 bg-white"
          />
        ) : (
          <div className="w-8 h-8 rounded-md bg-[#1A2942] flex items-center justify-center flex-shrink-0 relative overflow-hidden">
            <div className="absolute left-[5px] top-[25%] bottom-[25%] w-[2px] rounded-full bg-[#2DD4BF]" />
            <span className="text-[10px] font-bold text-white tracking-wide ml-[2px]">RTS</span>
          </div>
        )}
        <div className="flex-1 min-w-0">
          <p className="text-xs font-bold text-white leading-tight truncate">{activeOrg?.name ?? "ReachTheSoul"}</p>
          <p className="text-[10px] text-sidebar-foreground/50 leading-tight">
            {activeOrg?.name ? "Powered by ReachTheSoul" : "reachthesoul.org"}
          </p>
        </div>
        <button
          className="lg:hidden p-1 rounded text-sidebar-foreground/60 hover:text-white transition-colors"
          onClick={onMobileClose}
        >
          <X size={16} />
        </button>
      </div>

      {/* Org Switcher — only renders if user has 2+ orgs */}
      <OrgSwitcher />

      {/* Nav */}
      <nav className="flex-1 px-3 py-4 flex flex-col gap-0.5 overflow-y-auto">
        {ungrouped.map((item) => renderItem(item))}

        {/* ── RTSChat group ── */}
        {chatItems.length > 0 && (
          <>
            <GroupHeader label="RTSChat" />
            {chatItems.map((item) => renderItem(item))}
          </>
        )}

        {/* ── RTSPremium group ── */}
        {premiumItems.length > 0 && (
          <>
            <GroupHeader label="RTS Premium" />
            {premiumItems.map((item) => renderItem(item))}
          </>
        )}

        {/* ── Admin (collapsible) ── */}
        {adminItem && renderItem(adminItem)}

        {/* ── Shared (Billing) ── */}
        {sharedItems.length > 0 && (
          <div className="mt-2 pt-2 border-t border-sidebar-border/50 flex flex-col gap-0.5">
            {sharedItems.map((item) => renderItem(item))}
          </div>
        )}
      </nav>

      {/* Platform Admin — only visible for platform admins */}
      {isPlatformAdmin && (
        <div className="px-3 pb-1 flex flex-col gap-0.5">
          <Link
            href="/dashboard/platform"
            className={cn(
              "flex items-center gap-2.5 px-3 py-2 rounded-md text-xs transition-colors border",
              pathname === "/dashboard/platform"
                ? "bg-amber-500/20 text-amber-300 border-amber-500/30"
                : "text-amber-400/60 hover:bg-amber-500/10 hover:text-amber-300 border-transparent"
            )}
          >
            <Shield size={14} />
            <span className="font-medium">Super Admin</span>
          </Link>
          <Link
            href="/dashboard/platform/auto-outreach"
            className={cn(
              "flex items-center gap-2.5 px-3 py-2 rounded-md text-xs transition-colors border",
              pathname === "/dashboard/platform/auto-outreach"
                ? "bg-amber-500/20 text-amber-300 border-amber-500/30"
                : "text-amber-400/60 hover:bg-amber-500/10 hover:text-amber-300 border-transparent"
            )}
          >
            <Rocket size={14} />
            <span className="font-medium">Auto Outreach</span>
          </Link>
        </div>
      )}

      {/* User Footer */}
      <div className="border-t border-sidebar-border px-3 py-3">
        <div className="flex items-center gap-2.5 px-2 mb-2">
          <div className="w-7 h-7 rounded-full bg-sidebar-primary/30 flex items-center justify-center text-xs text-white font-semibold flex-shrink-0">
            {userName.charAt(0)}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-xs font-medium text-white truncate">{userName}</p>
            <p className="text-[10px] text-sidebar-foreground/50 capitalize">{role}</p>
          </div>
        </div>
        <Link
          href="/dashboard/profile"
          className="w-full flex items-center gap-2 px-3 py-1.5 rounded-md text-xs text-sidebar-foreground/60 hover:bg-sidebar-accent hover:text-white transition-colors"
        >
          <CircleUser size={12} />
          <span>Profile & Settings</span>
        </Link>
        <button
          onClick={onLogout}
          className="w-full flex items-center gap-2 px-3 py-1.5 rounded-md text-xs text-sidebar-foreground/60 hover:bg-sidebar-accent hover:text-white transition-colors"
        >
          <LogOut size={12} />
          <span>Sign out</span>
        </button>
        <div className="mt-3 pt-3 border-t border-sidebar-border/50 text-center">
          <p className="text-[9px] text-sidebar-foreground/40 uppercase tracking-wider">Powered by</p>
          <p className="text-[10px] text-sidebar-foreground/60 font-medium">Blessing Media Global</p>
        </div>
      </div>
    </aside>
    </>
  );
}