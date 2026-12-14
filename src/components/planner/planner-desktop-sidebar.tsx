"use client";

import { useState } from "react";
import Link from "next/link";
import { BrandMark } from "@/components/nextevnt/brand-logo";
import { LayoutDashboard, Pin, type PhosphorIcon } from "@/components/ui/icons";
import { cn } from "@/lib/utils/cn";
import { BetaFeedback } from "./beta-feedback";
import { WorkspaceAccountMenu } from "./workspace-account-menu";
import type { WorkspaceRole } from "./workspace-switcher";

type NavGroup = { label: string; items: readonly { label: string; href: string; icon: PhosphorIcon }[] };

export function PlannerDesktopSidebar({ pinned, onTogglePin, home, role, pathname, groups }: {
  pinned: boolean;
  onTogglePin: () => void;
  home: string;
  role: WorkspaceRole;
  pathname: string;
  groups: readonly NavGroup[];
}) {
  const [hovered, setHovered] = useState(false);
  const [keyboardFocus, setKeyboardFocus] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const expanded = pinned || hovered || keyboardFocus || accountOpen;
  const roleLabel = role[0].toUpperCase() + role.slice(1);
  const navGroups = role === "vendor" ? [{ label: "Workspace", items: [{ label: "Overview", href: home, icon: LayoutDashboard }] }] : groups;

  return <aside data-desktop-sidebar data-collapsed={!expanded} data-pinned={pinned}
    onPointerEnter={event => { if (event.pointerType === "mouse") setHovered(true); }}
    onPointerLeave={event => { if (event.pointerType === "mouse") setHovered(false); }}
    onFocus={event => setKeyboardFocus(event.target.matches(":focus-visible"))}
    onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) setKeyboardFocus(false); }}
    className={cn("peer/workspace-sidebar fixed inset-y-3 left-3 z-40 hidden flex-col rounded-2xl border border-border-subtle bg-surface shadow-[0_8px_28px_-12px_rgba(26,41,35,.25)] motion-safe:transition-[width,box-shadow] motion-safe:duration-200 lg:flex", expanded ? "w-56" : "w-16", expanded && !pinned && "shadow-[0_14px_38px_-12px_rgba(26,41,35,.28)]")}>
    <div className={cn("flex h-14 shrink-0 items-center border-b border-border-subtle", expanded ? "justify-between gap-2 px-3" : "justify-center")}>
      <Link href={home} aria-label="NXTEVNT home" title={expanded ? undefined : "NXTEVNT home"} className="flex h-10 min-w-0 items-center gap-2 rounded-lg focus-visible:outline-2 focus-visible:outline-brand-primary">
        <span className="flex size-8 shrink-0 items-center justify-center"><BrandMark size="sm" /></span>
        <span className={cn("whitespace-nowrap text-[0.9375rem] font-bold tracking-[-0.02em]", !expanded && "sr-only")}>NXTEVNT</span>
      </Link>
      {expanded && <button type="button" aria-label="Pin sidebar" aria-pressed={pinned} title={pinned ? "Unpin sidebar" : "Pin sidebar"} onClick={onTogglePin}
        className={cn("grid size-9 shrink-0 place-items-center rounded-lg focus-visible:outline-2 focus-visible:outline-brand-primary", pinned ? "bg-surface-selected text-brand-primary" : "text-text-tertiary hover:bg-background-subtle hover:text-text-primary")}>
        <Pin className="size-[18px]" weight={pinned ? "fill" : "regular"} aria-hidden="true" />
      </button>}
    </div>
    <nav className="min-h-0 flex-1 space-y-3 overflow-y-auto px-2 py-3" aria-label={`${roleLabel} navigation`}>
      {navGroups.map((group, index) => <div key={group.label} className={cn(index > 0 && "border-t border-border-subtle pt-3")}>
        <p className={cn("mb-2 px-2.5 text-[0.625rem] font-bold uppercase tracking-[0.12em] text-text-tertiary", !expanded && "sr-only")}>{group.label}</p>
        <div className="space-y-1">{group.items.map(({ href, label, icon: Icon }) => {
          const active = pathname === href || (href !== home && pathname.startsWith(`${href}/`));
          return <Link key={href} href={href} aria-label={label} title={expanded ? undefined : label} aria-current={active ? "page" : undefined}
            className={cn("flex min-h-10 items-center gap-2.5 rounded-lg text-[13px] transition-colors focus-visible:outline-2 focus-visible:outline-brand-primary", expanded ? "px-3.5" : "justify-center", active ? "bg-surface-selected font-semibold text-brand-primary" : "text-text-secondary hover:bg-background-subtle hover:text-text-primary")}>
            <Icon className="size-5 shrink-0" weight={active ? "bold" : "regular"} aria-hidden="true" />
            <span className={expanded ? "truncate" : "sr-only"}>{label}</span>
          </Link>;
        })}</div>
      </div>)}
    </nav>
    <div className="shrink-0 space-y-2 border-t border-border-subtle p-2">
      {role === "planner" && <BetaFeedback collapsed={!expanded} />}
      <WorkspaceAccountMenu role={role} compact={!expanded} onOpenChange={setAccountOpen} />
    </div>
  </aside>;
}
