import type { ReactNode } from "react";
import Link from "next/link";
import { ArrowUpRight, type PhosphorIcon } from "@/components/ui/icons";
import { OverviewIconTile } from "./overview-metric-card";
import { eventDayOffset } from "@/lib/event-weather";
import { formatEventDate } from "@/lib/planner-events";
import { cn } from "@/lib/utils/cn";

export const overviewQueueRow = "relative flex h-16 min-w-0 items-center gap-3 px-4 sm:px-5";
export const overviewQueueMetadata = "mt-0.5 block truncate text-sm leading-5 text-text-secondary";

export function OverviewQueueHeader({ id, title, icon, tone = "sage" }: {
  id: string; title: string; icon: PhosphorIcon; tone?: "sage" | "amber";
}) {
  return <header className="flex min-h-20 items-center justify-between gap-3 px-4 py-4 sm:px-5"><h2 id={id} className="text-lg font-semibold tracking-tight">{title}</h2><OverviewIconTile icon={icon} tone={tone} /></header>;
}

export function OverviewQueueFooter({ label, href, onClick, tone = "sage" }: { label: string; href?: string; onClick?: () => void; tone?: "sage" | "amber" }) {
  const className = cn("flex min-h-11 items-center justify-between gap-2 rounded-xl px-3 py-2.5 text-sm font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-primary", tone === "amber" ? "bg-[#fdf8ef] text-[#8a6537] hover:bg-[#f8eedb]" : "bg-[#f1f7f2] text-[#42634e] hover:bg-[#e6f1e9]");
  const content = <>{label}<ArrowUpRight className="size-4 shrink-0" aria-hidden="true" /></>;
  return <footer className="mt-auto px-4 pb-4 pt-3 sm:px-5">{href ? <Link href={href} className={className}>{content}</Link> : <button type="button" onClick={onClick} className={cn(className, "w-full text-left")}>{content}</button>}</footer>;
}

export function OverviewDueDate({ date, today }: { date?: string; today: string; blocked?: boolean }): ReactNode {
  const days = date && today ? eventDayOffset(date, today) : NaN;
  const overdue = days < 0;
  const fullDate = date ? formatEventDate(date, { weekday: "short", day: "numeric", month: "short", year: "numeric" }).replace(",", "") : "";
  return <span title={fullDate || undefined} className={cn("font-medium", overdue ? "text-error" : days === 0 ? "text-[#9b6b23]" : "text-text-secondary")}>
    {!date ? "No due date" : overdue ? `${Math.abs(days)} ${days === -1 ? "day" : "days"} overdue` : days === 0 ? "Due today" : `Due ${fullDate}`}
  </span>;
}
