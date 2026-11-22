"use client";

import { useEffect, useState } from "react";
import { cn } from "@/lib/utils/cn";

export function moodboardDate(value: string) {
  const date = new Date(value);
  return Number.isFinite(date.getTime()) ? date.toLocaleDateString("en-NG", { day: "numeric", month: "short", timeZone: "Africa/Lagos" }) : "Date not recorded";
}

export function useMoodboardClock() {
  const [now, setNow] = useState(0);
  useEffect(() => {
    const first = setTimeout(() => setNow(Date.now()), 0);
    const timer = setInterval(() => setNow(Date.now()), 60_000);
    return () => { clearTimeout(first); clearInterval(timer); };
  }, []);
  return now;
}

export function moodboardRelativeTime(value: string, now: number) {
  const elapsed = now - Date.parse(value);
  if (!now || !Number.isFinite(elapsed) || elapsed < 0) return moodboardDate(value);
  if (elapsed < 60_000) return "just now";
  if (elapsed < 3_600_000) return `${Math.floor(elapsed / 60_000)}m ago`;
  if (elapsed < 86_400_000) return `${Math.floor(elapsed / 3_600_000)}h ago`;
  if (elapsed < 604_800_000) return `${Math.floor(elapsed / 86_400_000)}d ago`;
  return moodboardDate(value);
}

export function MoodboardAvatar({ name, className }: { name: string; className?: string }) {
  return <span title={name} aria-label={name} className={cn("inline-flex size-7 shrink-0 items-center justify-center rounded-full bg-[#f5a000] text-xs font-medium text-white", className)}>{name.trim().charAt(0).toUpperCase() || "P"}</span>;
}

export function MoodboardPublication({ published, archived = false }: { published: boolean; archived?: boolean }) {
  return <span className={cn("inline-flex items-center whitespace-nowrap rounded-full border px-2.5 py-1 text-[11px] font-medium leading-none", archived ? "border-[#e2e4e9] bg-[#f5f6f8] text-text-tertiary" : published ? "border-[#d3d0ff] bg-[#f1f0ff] text-[#493cf0]" : "border-[#e1e4e9] bg-[#f7f8fa] text-text-secondary")}>{archived ? "Archived" : published ? "Live with client" : "Draft"}</span>;
}
