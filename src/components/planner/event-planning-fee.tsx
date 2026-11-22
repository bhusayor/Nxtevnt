"use client";

import { useState, type FormEvent } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { Check, Pencil, X } from "@/components/ui/icons";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { formatBudgetMoney } from "@/lib/planner-budget";
import { feeSummary, savePlanningFee } from "@/lib/planner-prospects";
import { isEventCancelled, type PlannerEvent } from "@/lib/planner-events";

export function EventPlanningFee({ event }: { event: PlannerEvent }) {
  const summary = feeSummary(event), currency = event.planningFeeCurrency || event.currency || "NGN";
  const [open, setOpen] = useState(false), [fee, setFee] = useState(""), [paid, setPaid] = useState(""), [error, setError] = useState("");
  function save(form: FormEvent) {
    form.preventDefault();
    try { savePlanningFee(event.id, Number(fee), Number(paid)); setOpen(false); }
    catch (problem) { setError(problem instanceof Error ? problem.message : "Your fee could not be saved. Please try again."); }
  }
  return <section aria-label="Your planning fee" className="min-w-0 rounded-xl border border-[#e5decb] bg-[#fffcf5] p-3.5">
    <div className="flex flex-wrap items-center justify-between gap-2"><h2 className="text-xs font-semibold">Your planning fee</h2>{summary.total > 0 && summary.balance < .005 && <span className="inline-flex items-center gap-1 rounded-full bg-[#eaf4e8] px-2 py-1 text-[10px] font-semibold text-brand-primary"><Check className="size-3" aria-hidden="true" />Paid in full</span>}</div>
    <dl className="mt-3 grid grid-cols-3 gap-2">{[["Agreed fee", summary.total], ["Total paid", summary.paid], ["Balance left", summary.balance]].map(([label, amount]) => <div key={label} className="min-w-0"><dt className="text-[11px] text-text-secondary">{label}</dt><dd className="mt-1 break-words text-sm font-semibold tabular-nums">{formatBudgetMoney(Number(amount), currency)}</dd></div>)}</dl>
    <Dialog.Root open={open} onOpenChange={next => { if (next) { setFee(String(summary.total)); setPaid(String(summary.paid)); setError(""); } setOpen(next); }}><Dialog.Trigger asChild><button type="button" disabled={isEventCancelled(event)} className="mt-3 inline-flex min-h-8 items-center gap-1.5 text-xs font-semibold text-brand-primary hover:underline disabled:opacity-40"><Pencil className="size-3" aria-hidden="true" />Edit fee &amp; paid</button></Dialog.Trigger><Dialog.Portal><Dialog.Overlay className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm" /><Dialog.Content className="fixed left-1/2 top-1/2 z-50 w-[calc(100vw-2rem)] max-w-md -translate-x-1/2 -translate-y-1/2 rounded-2xl bg-white p-6 shadow-xl"><div className="flex items-start justify-between gap-3"><div><Dialog.Title className="text-lg font-semibold">Your planning fee</Dialog.Title><Dialog.Description className="mt-2 text-sm leading-6 text-text-secondary">Update your agreed fee and the total you’ve received. This is separate from the event budget.</Dialog.Description></div><Dialog.Close asChild><button type="button" aria-label="Close planning fee editor" className="flex size-8 shrink-0 items-center justify-center rounded-lg hover:bg-background-subtle"><X className="size-4" /></button></Dialog.Close></div><form onSubmit={save} className="mt-5 space-y-4"><Input label={`Agreed fee (${currency})`} type="number" min="0" step="0.01" required value={fee} onChange={e => { setFee(e.target.value); setError(""); }} /><Input label={`Total paid (${currency})`} type="number" min="0" step="0.01" required value={paid} onChange={e => { setPaid(e.target.value); setError(""); }} /><p className="text-xs text-text-secondary">Include any payments already recorded on your invoices.</p>{error && <p role="alert" className="text-sm text-error">{error}</p>}<div className="flex justify-end gap-2 border-t border-border-subtle pt-4"><Dialog.Close asChild><Button type="button" variant="outline">Cancel</Button></Dialog.Close><Button type="submit">Save fee &amp; paid</Button></div></form></Dialog.Content></Dialog.Portal></Dialog.Root>
  </section>;
}
