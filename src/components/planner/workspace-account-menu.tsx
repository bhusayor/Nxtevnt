"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";
import Link from "next/link";
import { ChevronDown, LogOut, UserRound } from "@/components/ui/icons";
import { usePlannerOwnerName } from "@/lib/planner-team";
import { cn } from "@/lib/utils/cn";
import { plannerAccountLinks } from "./planner-navigation";
import type { WorkspaceRole } from "./workspace-switcher";

const linkStyle = "flex min-h-10 items-center gap-2.5 rounded-lg px-3 text-sm font-medium focus-visible:outline-2 focus-visible:outline-brand-primary";

function endWorkspaceSession() {
  try {
    for (const key of ["nxtevnt-account-type", "nxtevnt-signup-name", "nxtevnt.planner.staff-id", "nxtevnt.client.enquiry", "nxtevnt.signup.enquiry"]) {
      window.sessionStorage.removeItem(key);
    }
  } catch { /* The sign-in page remains available when storage is blocked. */ }
}

export function WorkspaceAccountMenu({ role, compact = false, onOpenChange, onNavigate }: {
  role: WorkspaceRole;
  compact?: boolean;
  onOpenChange?: (open: boolean) => void;
  onNavigate?: () => void;
}) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const id = useId();
  const name = usePlannerOwnerName();
  const initials = name.split(/\s+/).slice(0, 2).map(part => part[0]).join("").toUpperCase();
  const links = role === "planner" ? plannerAccountLinks : [{ label: "Profile", href: "/planner/profile", icon: UserRound }];
  const changeOpen = useCallback((value: boolean) => {
    setOpen(value);
    onOpenChange?.(value);
  }, [onOpenChange]);

  useEffect(() => {
    if (!open) return;
    function dismissOutside(event: PointerEvent) {
      if (event.target instanceof Node && !root.current?.contains(event.target)) changeOpen(false);
    }
    document.addEventListener("pointerdown", dismissOutside);
    return () => document.removeEventListener("pointerdown", dismissOutside);
  }, [open, changeOpen]);

  function navigate() {
    changeOpen(false);
    onNavigate?.();
  }

  return <div ref={root} className="relative" onBlur={event => {
    if (open && !event.currentTarget.contains(event.relatedTarget)) changeOpen(false);
  }} onKeyDown={event => {
    if (!open || event.key !== "Escape") return;
    event.preventDefault();
    event.stopPropagation();
    trigger.current?.focus();
    changeOpen(false);
  }}>
    <button ref={trigger} type="button" aria-label={`Account menu for ${name}`} aria-expanded={open} aria-controls={open ? id : undefined} title={compact ? "Account menu" : undefined} onClick={() => changeOpen(!open)}
      className={cn("flex min-h-12 w-full items-center gap-2.5 rounded-xl text-left transition-colors hover:bg-background-subtle focus-visible:outline-2 focus-visible:outline-brand-primary", compact ? "justify-center" : "px-2", open && "bg-background-subtle")}>
      <span aria-hidden="true" className="flex size-8 shrink-0 items-center justify-center rounded-full bg-[#e3ebe5] text-[11px] font-bold text-brand-primary">{initials}</span>
      <span className={compact ? "sr-only" : "min-w-0 flex-1"}>
        <span className="block truncate text-sm font-semibold">{name}</span>
        <span className="block truncate text-xs text-text-tertiary">Personal account</span>
      </span>
      {!compact && <ChevronDown className={cn("size-4 shrink-0 text-text-tertiary transition-transform", open && "rotate-180")} aria-hidden="true" />}
    </button>
    {open && <nav id={id} aria-label="Account actions" className="absolute bottom-full left-0 z-10 mb-2 w-full min-w-44 rounded-xl border border-border-subtle bg-white p-1.5 shadow-[var(--shadow-lg)]">
      {links.map(({ label, href, icon: Icon }) => <Link key={href} href={href} onClick={navigate} className={cn(linkStyle, "text-text-secondary hover:bg-background-subtle hover:text-text-primary")}>
        <Icon className="size-4 shrink-0" aria-hidden="true" />{label}
      </Link>)}
      <div className="mt-1 border-t border-border-subtle pt-1">
        <Link href="/login" replace onClick={() => { endWorkspaceSession(); navigate(); }} className={cn(linkStyle, "text-error hover:bg-error-soft")}>
          <LogOut className="size-4 shrink-0" aria-hidden="true" />Sign out
        </Link>
      </div>
    </nav>}
  </div>;
}
