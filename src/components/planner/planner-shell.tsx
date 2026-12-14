"use client";

import type { ReactNode } from "react";
import { useEffect, useState, useSyncExternalStore } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Bell,
  LayoutDashboard,
  Wallet,
  X,
} from "@/components/ui/icons";

import { plannerNavGroups } from "./planner-navigation";
import { clientNavGroups } from "./client-service-navigation";
import { PlannerDesktopSidebar } from "./planner-desktop-sidebar";
import { BetaFeedback } from "./beta-feedback";
import { WorkspaceAccountMenu } from "./workspace-account-menu";
import { PlannerProHeaderLink } from "./profile/pro-header-link";
import { migrateLegacyLeads } from "@/lib/planner-prospects";
import { BrandMark } from "@/components/nextevnt/brand-logo";
import { WorkspaceSwitcher, type WorkspaceRole } from "@/components/planner/workspace-switcher";
import { useCreditBalance } from "@/lib/planner-credits";
import { usePlannerOwnerName } from "@/lib/planner-team";
import { addGuestMilestoneToExistingEvents, usePlannerEvents } from "@/lib/planner-events";
import { eventAccess } from "@/lib/event-access";
import { cn } from "@/lib/utils/cn";


function isActive(pathname: string, href: string) {
  return href === "/planner" || href === "/client" ? pathname === href : pathname.startsWith(href);
}

const notificationClass = "relative flex size-9 shrink-0 items-center justify-center rounded-full border border-white/90 bg-white/85 text-text-secondary shadow-sm transition-colors hover:bg-white sm:size-10";
const sidebarPinKey = "nxtevnt.workspace.sidebar-pinned";
const sidebarPinChanged = "nxtevnt:sidebar-pin-changed";
let sidebarPinFallback: boolean | undefined;

function readSidebarPin() {
  if (sidebarPinFallback !== undefined) return sidebarPinFallback;
  try { return window.localStorage.getItem(sidebarPinKey) === "true"; }
  catch { return false; }
}

function subscribeSidebarPin(update: () => void) {
  window.addEventListener(sidebarPinChanged, update);
  window.addEventListener("storage", update);
  return () => {
    window.removeEventListener(sidebarPinChanged, update);
    window.removeEventListener("storage", update);
  };
}

function setSidebarPin(pinned: boolean) {
  try {
    window.localStorage.setItem(sidebarPinKey, String(pinned));
    sidebarPinFallback = undefined;
  } catch { sidebarPinFallback = pinned; }
  window.dispatchEvent(new Event(sidebarPinChanged));
}

function ClientAccessBell() {
  const events = usePlannerEvents();
  const accessUpdates = events.reduce((count, event) => {
    const access = eventAccess(event);
    return count + access.requests.filter(request => request.status === "pending").length +
      access.partners.filter(person => person.from === "planner" && person.status === "waiting").length;
  }, 0);
  return <Link href="/client#event-access" className={notificationClass} aria-label={accessUpdates ? `Notifications · ${accessUpdates} event access updates` : "Notifications"}>
    <Bell aria-hidden="true" className="size-5" weight="regular" />
    {accessUpdates > 0 && <span className="absolute right-1 top-1 size-1.5 rounded-full bg-error ring-2 ring-white" />}
  </Link>;
}

export function PlannerShell({ children, role = "planner" }: { children: ReactNode; role?: WorkspaceRole }) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const sidebarPinned = useSyncExternalStore(subscribeSidebarPin, readSidebarPin, () => false);
  const credits = useCreditBalance();
  const ownerName = usePlannerOwnerName();
  const ownerInitials = ownerName.split(/\s+/).slice(0, 2).map(part => part[0]).join("").toUpperCase();
  const creditLabel = credits.toLocaleString("en-NG", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const pathname = usePathname();
  const workspaceGroups = role === "client" ? clientNavGroups : plannerNavGroups;
  const home = role === "planner" ? "/planner" : `/${role}`;
  const roleLabel = role[0].toUpperCase() + role.slice(1);
  const sectionLabel = pathname === home ? "Overview" : pathname.startsWith("/planner/events/") ? "Event workspace" : pathname.split("/").at(-1)!.replaceAll("-", " ");

  useEffect(() => {
    if (role === "planner") { addGuestMilestoneToExistingEvents(); migrateLegacyLeads(); }
  }, [role]);

  useEffect(() => {
    const plannerReview = role === "planner" && (pathname === "/planner" ||
      ["events", "profile", "invoices", "vendors", "clients", "team", "bookings", "settings", "templates", "guide"].some(section => {
        const path = `/planner/${section}`;
        return pathname === path || pathname.startsWith(`${path}/`);
      }));
    if (!plannerReview && role !== "client") return;
    void import("@/lib/seed-business-demo").then(module => {
      if (plannerReview) module.seedBusinessDemoContent();
      module.seedEventAccessDemoContent();
    }).catch(() => { /* A storage restriction must not block the workspace. The next visit can retry. */ });
  }, [pathname, role]);

  return (
    <div className="app-canvas min-h-screen">
      <PlannerDesktopSidebar pinned={sidebarPinned} onTogglePin={() => setSidebarPin(!sidebarPinned)} home={home} role={role} pathname={pathname} groups={workspaceGroups} />

      <div className="motion-safe:transition-[padding-left] motion-safe:duration-200 lg:pl-20 lg:peer-data-[collapsed=false]/workspace-sidebar:pl-60">
        <header className="flex h-16 items-center justify-between gap-2 px-3 max-[359px]:gap-1 max-[359px]:px-2 sm:gap-3 sm:px-6 lg:px-10">
          <div className="flex min-w-0 items-center gap-3">
            <Dialog.Root open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
              <Dialog.Trigger asChild><button type="button" className="flex size-10 shrink-0 items-center justify-center rounded-full border border-white/80 bg-white/75 text-brand-primary shadow-sm backdrop-blur-xl transition-colors hover:bg-surface-selected focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary lg:hidden" aria-label="Open dashboard navigation"><LayoutDashboard aria-hidden="true" className="size-[22px]" weight="bold" /></button></Dialog.Trigger>
              <Dialog.Portal>
                <Dialog.Overlay className="fixed inset-0 z-50 bg-[#17251d]/55 data-[state=open]:animate-in data-[state=closed]:animate-out lg:hidden" />
                <Dialog.Content className="fixed inset-y-2 left-2 z-50 flex w-[min(19rem,85vw)] flex-col rounded-2xl border border-border-subtle bg-white shadow-2xl focus:outline-none lg:hidden" aria-describedby="mobile-navigation-description">
                  <Dialog.Title className="sr-only">Dashboard navigation</Dialog.Title><Dialog.Description id="mobile-navigation-description" className="sr-only">Navigate your NXTEVNT workspace.</Dialog.Description>
                  <div className="flex items-center justify-between gap-2 p-3"><Link href={home} onClick={() => setMobileMenuOpen(false)} className="flex h-12 flex-1 items-center gap-2 rounded-xl border border-border-subtle px-3" aria-label="NXTEVNT home"><BrandMark size="sm" /><span className="text-sm font-bold tracking-[-0.02em] text-text-primary">NXTEVNT</span></Link><Dialog.Close asChild><button type="button" aria-label="Close dashboard navigation" className="flex size-10 shrink-0 items-center justify-center rounded-lg text-text-secondary hover:bg-background-subtle"><X className="size-5" weight="bold" aria-hidden="true" /></button></Dialog.Close></div>
                  <nav className="min-h-0 flex-1 space-y-5 overflow-y-auto px-4 py-4" aria-label="Mobile workspace navigation">
                    {role !== "vendor" ? workspaceGroups.map((group) => (
                      <div key={group.label}>
                        <p className="mb-2 px-3 text-[0.625rem] font-bold uppercase tracking-[0.12em] text-text-tertiary">{group.label}</p>
                        <div className="space-y-1">
                          {group.items.map((item) => {
                            const Icon = item.icon;
                            const active = isActive(pathname, item.href);
                            return <Link key={item.href} href={item.href} onClick={() => setMobileMenuOpen(false)} aria-current={active ? "page" : undefined} className={cn("flex min-h-11 items-center gap-3 rounded-lg px-3 text-sm transition-colors", active ? "bg-[#e7e9ee] font-semibold text-[#172b42]" : "text-text-secondary hover:bg-background-subtle hover:text-text-primary")}><Icon className="size-5 shrink-0" weight={active ? "bold" : "regular"} aria-hidden="true" /><span>{item.label}</span></Link>;
                          })}
                        </div>
                      </div>
                    )) : <Link href={home} onClick={() => setMobileMenuOpen(false)} className="flex min-h-11 items-center gap-3 rounded-lg bg-[#e7e9ee] px-3 text-sm font-semibold text-[#172b42]"><LayoutDashboard className="size-5" weight="bold" aria-hidden="true" />Overview</Link>}
                  </nav>
                  <div className="shrink-0 space-y-2 border-t border-border-subtle px-3 py-3 pb-[max(.75rem,env(safe-area-inset-bottom))]">
                    {role === "planner" && <Link href="/planner/credits" onClick={() => setMobileMenuOpen(false)} aria-current={pathname === "/planner/credits" ? "page" : undefined} className="mb-3 flex min-h-12 items-center gap-3 rounded-xl border border-[#eedec6] bg-[#fdf8ef] px-3 text-sm font-semibold text-[var(--credit-gold)] transition-colors hover:bg-[#faf0df] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary"><Wallet className="size-5 shrink-0" weight="regular" aria-hidden="true" /><span className="flex-1">Credits</span><span className="rounded-full bg-white px-2.5 py-1 text-xs tabular-nums">{creditLabel} available</span></Link>}
                    {role === "planner" && <BetaFeedback />}
                    <WorkspaceAccountMenu role={role} onNavigate={() => setMobileMenuOpen(false)} />
                  </div>
                </Dialog.Content>
              </Dialog.Portal>
            </Dialog.Root>
            <div className="hidden min-w-0 items-center gap-2 text-xs lg:flex">
              <span className="shrink-0 text-text-tertiary">{roleLabel} workspace</span>
              <span className="text-border-strong">/</span>
              <span className="truncate font-medium capitalize text-text-primary">{sectionLabel}</span>
            </div>
          </div>

          <div data-workspace-header-pill className="ml-auto flex shrink-0 items-center gap-1 rounded-full border border-white/80 bg-white/75 p-1 shadow-[0_2px_8px_rgba(31,42,35,.08),inset_0_1px_0_rgba(255,255,255,.9)] backdrop-blur-xl backdrop-saturate-150 sm:gap-2 sm:p-1.5">
            <Link href="/planner/credits" aria-label={`View credits, ${creditLabel} available`} title={`${creditLabel} credits available`} className="flex h-9 shrink-0 items-center gap-1.5 rounded-full border border-white/90 bg-white/85 px-2.5 text-xs font-semibold tabular-nums text-[var(--credit-gold)] shadow-sm transition-colors hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--credit-gold)] max-[359px]:gap-1 max-[359px]:px-2 sm:h-10 sm:gap-2 sm:px-4 sm:text-sm">
              <Wallet aria-hidden="true" className="size-4 shrink-0 sm:size-[18px]" weight="regular" />
              <span>{creditLabel}</span>
            </Link>
            {role === "planner" && <PlannerProHeaderLink />}
            <WorkspaceSwitcher role={role} />
            {role === "client" ? <ClientAccessBell /> : <Link href="/planner/notifications" className={notificationClass} aria-label="Notifications">
              <Bell aria-hidden="true" className="size-5" weight="regular" />
              <span className="absolute right-1 top-1 size-1.5 rounded-full bg-error ring-2 ring-white" />
            </Link>}
            <Link href="/planner/profile" aria-label={`${ownerName}, view your profile`} className="flex size-9 shrink-0 items-center justify-center rounded-full border-2 border-white bg-[#8299a2] text-xs font-semibold text-[#10242c] shadow-sm transition-shadow hover:ring-2 hover:ring-border-default sm:size-10">
              {ownerInitials}
            </Link>
          </div>
        </header>

        <main className="min-h-[calc(100vh-64px)] min-w-0 px-4 py-6 pb-[max(2rem,env(safe-area-inset-bottom))] sm:px-6 lg:px-10 lg:py-8">{children}</main>
      </div>
    </div>
  );
}
