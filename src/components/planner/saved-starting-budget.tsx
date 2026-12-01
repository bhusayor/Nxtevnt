"use client";

import { Download, Wallet } from "@/components/ui/icons";
import { formatCostRange } from "@/components/landing/public-cost-estimate";
import { useBrowserReady } from "@/lib/planner-events";
import { readStartingBudget, startingBudgetCsv, type BudgetRole } from "@/lib/starting-budget";

export function SavedStartingBudget({ role }: { role: BudgetRole }) {
  const ready = useBrowserReady();
  const budget = ready ? readStartingBudget(role) : null;
  if (!budget) return null;

  return <section aria-label="Saved starting budget" className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-border-subtle bg-surface p-4 sm:p-5">
    <div className="flex items-start gap-3">
      <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-surface-selected text-brand-primary"><Wallet aria-hidden="true" className="size-5" /></span>
      <div>
        <h2 className="text-sm font-semibold">Saved starting budget</h2>
        <p className="mt-1 text-lg font-semibold text-brand-primary">{formatCostRange(budget)}</p>
        <p className="mt-1 text-xs text-text-secondary">{budget.level} · {budget.eventType} in {budget.city} · {budget.guests.toLocaleString("en-NG")} guests</p>
      </div>
    </div>
    <a className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-border-subtle px-3 text-sm font-semibold text-brand-primary hover:bg-surface-selected" href={startingBudgetCsv(budget)} download="nxtevnt-starting-budget.csv"><Download aria-hidden="true" className="size-4" /> Download budget</a>
  </section>;
}
