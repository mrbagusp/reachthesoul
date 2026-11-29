"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Mail,
  LayoutDashboard, Users, Ticket, MessageSquare, MessageCircle,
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

interface NavChild {
  label: string;
  href: string;
  icon: React.ElementType;
  gate?: FeatureKey;         // if set, child is locked (padlock) when plan lacks this feature
}

interface NavItem {
  label: string;
  href: string;
  icon: React.ElementType;
  roles: UserRole[];
  gate?: FeatureKey;         // if set on a parent, the whole dropdown is a locked (premium) group
  children?: NavChild[];
}

const navItems: NavItem[] = [
  { label: "How to Start", href: "/dashboard/start", icon: Rocket, roles: ["supervisor", "admin"] },
  { label: "Overview", href: "/dashboard", icon: LayoutDashboard, roles: ["agent", "supervisor", "admin"] },

  // ── RTS Chat (dropdown) ──
  {
    label: "RTS Chat", href: "/dashboard/admin/auto-reply", icon: MessageSquare, roles: ["supervisor", "admin"],
    children: [
      { label: "Analytics", href: "/dashboard/analytics", icon: BarChart2 },
      { label: "Auto-Reply", href: "/dashboard/admin/auto-reply", icon: Zap },
      { label: "Social Accounts", href: "/dashboard/admin/social-accounts", icon: Share2 },
      { label: "Chat Widget", href: "/dashboard/admin/widget", icon: MessageSquare },
      { label: "Add WhatsApp", href: "/dashboard/admin/add-whatsapp", icon: MessageCircle, gate: "whatsapp" },
      { label: "WhatsApp Templates", href: "/dashboard/admin/whatsapp-templates", icon: MessageSquare, gate: "whatsapp" },
      { label: "Email Inbox", href: "/dashboard/admin/email", icon: Mail },
      { label: "AI Settings", href: "/dashboard/admin/ai-settings", icon: Bot },
    ],
  },

  // ── RTS CRM (dropdown, locked for chat-only plans) ──
  {
    label: "RTS CRM", href: "/dashboard/respondents", icon: Users, roles: ["agent", "supervisor", "admin"], gate: "crmAccess",
    children: [
      { label: "Respondents", href: "/dashboard/respondents", icon: Users, gate: "crmAccess" },
      { label: "Tickets", href: "/dashboard/tickets", icon: Ticket, gate: "crmAccess" },
      { label: "Calls", href: "/dashboard/calls", icon: PhoneCall, gate: "crmAccess" },
      { label: "Schedule", href: "/dashboard/schedule", icon: CalendarDays, gate: "crmAccess" },
      { label: "Team", href: "/dashboard/team", icon: Users, gate: "crmAccess" },
      { label: "Reports", href: "/dashboard/reports", icon: BarChart2, gate: "crmAccess" },
      { label: "Progress Steps", href: "/dashboard/admin/progress-steps", icon: ListOrdered, gate: "crmAccess" },
      { label: "Outcomes", href: "/dashboard/admin/outcomes", icon: CheckCircle2, gate: "crmAccess" },
      { label: "Program Sources", href: "/dashboard/admin/program-sources", icon: Tv2, gate: "crmAccess" },
      { label: "Call Settings", href: "/dashboard/admin/call-settings", icon: PhoneCall, gate: "crmAccess" },
    ],
  },

  // ── Shared ──
  { label: "Billing",  href: "/dashboard/billing",  icon: CreditCard,   roles: ["admin"] },
  {
    label: "Admin", href: "/dashboard/admin", icon: Settings, roles: ["admin"],
    children: [
      { label: "Users", href: "/dashboard/admin/users", icon: UserCog },
      { label: "Categories", href: "/dashboard/admin/categories", icon: Tag },
      { label: "Lead Sources", href: "/dashboard/admin/lead-sources", icon: Globe },
      { label: "Integrations", href: "/dashboard/admin/integrations", icon: Plug },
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
  const { getOnlineCount, initialized } = usePresenceStore();
  const onlineCount  = initialized ? getOnlineCount() : 0;
  const { missedCount } = useCallStore();
  const activeOrg = useOrgStore((s) => s.activeOrg);
  const isPlatformAdmin = useAuthStore((s) => s.currentUser?.isPlatformAdmin ?? false);

  const plan = (activeOrg?.plan ?? "free") as PlanTier;

  // Which dropdown menus are open. Default: open the one the current page lives in.
  const menuContains = (item: NavItem) =>
    item.children?.some((c) => pathname === c.href || pathname.startsWith(c.href + "/")) ?? false;
  const [openMenus, setOpenMenus] = useState<Record<string, boolean>>({});
  const toggleMenu = (label: string) =>
    setOpenMenus((m) => ({ ...m, [label]: !(m[label] ?? false) }));

  // Close mobile drawer on route change
  useEffect(() => { onMobileClose(); }, [pathname]);

  const visibleItems = navItems.filter((item) => item.roles.includes(role));

  // A child is locked if its gate feature isn't in the plan (platform admin always unlocked)
  const childLocked = (child: NavChild) =>
    !!child.gate && !isPlatformAdmin && !isFeatureAvailable(plan, child.gate);

  // Render one nav item: dropdown (with lockable children) or a plain link.
  const renderItem = (item: NavItem) => {
    const Icon = item.icon;
    const hasChildren = item.children && item.children.length > 0;

    if (hasChildren) {
      const isOpen = openMenus[item.label] ?? menuContains(item);
      const parentLocked = !!item.gate && !isPlatformAdmin && !isFeatureAvailable(plan, item.gate);
      return (
        <div key={item.label}>
          <button
            onClick={() => toggleMenu(item.label)}
            className={cn(
              "w-full flex items-center justify-between gap-2.5 px-3 py-2 rounded-md text-sm transition-colors",
              "text-sidebar-foreground/80 hover:bg-sidebar-accent hover:text-white"
            )}
          >
            <span className="flex items-center gap-2.5">
              <Icon size={16} />
              <span className="font-medium">{item.label}</span>
              {parentLocked && <Lock size={11} className="text-sidebar-foreground/40" />}
            </span>
            <ChevronDown size={13} className={cn("transition-transform", isOpen && "rotate-180")} />
          </button>
          {isOpen && (
            <div className="mt-0.5 ml-4 flex flex-col gap-0.5">
              {item.children!.map((child) => {
                const CIcon = child.icon;
                const childActive = pathname === child.href || pathname.startsWith(child.href + "/");
                const locked = childLocked(child);
                const isTeam  = child.href === "/dashboard/team";
                const isCalls = child.href === "/dashboard/calls";
                return (
                  <Link
                    key={child.href}
                    href={child.href}
                    className={cn(
                      "flex items-center gap-2.5 px-3 py-1.5 rounded-md text-xs transition-colors",
                      childActive
                        ? "bg-sidebar-primary/20 text-white"
                        : "text-sidebar-foreground/60 hover:bg-sidebar-accent hover:text-white",
                      locked && "opacity-60"
                    )}
                  >
                    <CIcon size={13} />
                    <span className="flex-1">{child.label}</span>
                    {locked ? (
                      <Lock size={11} className="text-sidebar-foreground/40" />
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
              })}
            </div>
          )}
        </div>
      );
    }

    // Plain link (Overview, How to Start, Billing)
    const isActive = item.href === "/dashboard" ? pathname === "/dashboard" : (pathname === item.href || pathname.startsWith(item.href + "/"));
    return (
      <Link
        key={item.href}
        href={item.href}
        className={cn(
          "flex items-center gap-2.5 px-3 py-2 rounded-md text-sm transition-colors",
          isActive
            ? "bg-sidebar-primary text-white"
            : "text-sidebar-foreground/70 hover:bg-sidebar-accent hover:text-white"
        )}
      >
        <Icon size={15} />
        <span className="flex-1">{item.label}</span>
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
        {visibleItems.filter((i) => i.href !== "/dashboard/billing").map((item) => renderItem(item))}

        {/* Billing pinned at the bottom with a divider */}
        {visibleItems.some((i) => i.href === "/dashboard/billing") && (
          <div className="mt-2 pt-2 border-t border-sidebar-border/50 flex flex-col gap-0.5">
            {renderItem(visibleItems.find((i) => i.href === "/dashboard/billing")!)}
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