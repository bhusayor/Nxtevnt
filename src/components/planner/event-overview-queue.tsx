import type { ReactNode } from "react";
import Link from "next/link";
import { ArrowRight } from "@/components/ui/icons";
import { formatShortEventDate } from "@/lib/planner-events";
import { cn } from "@/lib/utils/cn";

export const overviewQueueRow = "relative flex min-h-24 items-center gap-3 px-4 py-3.5 sm:px-5";
export const overviewQueueMetadata = "mt-0.5 block break-words text-xs leading-5 text-text-secondary";

export function OverviewQueueHeader({ id, title, description, action }: {
  id: string;
  title: string;
  description: string;
  action: { label: string } & ({ href: string } | { onClick: () => void });
}) {
  const actionClass = "inline-flex min-h-10 shrink-0 items-center gap-1.5 text-xs font-semibold text-brand-primary hover:underline focus-visible:outline-2 focus-visible:outline-brand-primary";
  const actionContent = <>{action.label}<ArrowRight className="size-3.5" aria-hidden="true" /></>;
  return <header className="flex min-h-20 items-center justify-between gap-3 border-b border-border-subtle px-4 py-3.5 sm:px-5">
    <div className="min-w-0">
      <h2 id={id} className="text-base font-semibold tracking-tight">{title}</h2>
      <p className="mt-0.5 text-xs leading-5 text-text-secondary">{description}</p>
    </div>
    {"href" in action ? <Link href={action.href} className={actionClass}>{actionContent}</Link> : <button type="button" onClick={action.onClick} className={actionClass}>{actionContent}</button>}
  </header>;
}

export function OverviewDueDate({ date, today, blocked }: { date?: string; today: string; blocked?: boolean }): ReactNode {
  const overdue = Boolean(date && today && date < today);
  return <span className={cn("mt-1.5 inline-flex rounded-md px-2 py-0.5 text-xs font-medium leading-4", overdue ? "bg-error-soft text-error" : blocked ? "bg-[#fff3e8] text-[#9b632e]" : "bg-[#f1f4f1] text-text-secondary")}>
    {blocked && "Blocked · "}{date ? `${overdue ? "Overdue" : "Due"} ${formatShortEventDate(date)}` : "No due date yet"}
  </span>;
}
