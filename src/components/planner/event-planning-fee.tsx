"use client";

import { useState, type FormEvent } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { Check, Pencil, ReceiptText, X } from "@/components/ui/icons";
import { ActionMenu } from "@/components/ui/action-menu";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { formatBudgetMoney } from "@/lib/planner-budget";
import { feeSummary, savePlanningFee } from "@/lib/planner-prospects";
import { isEventCancelled, type PlannerEvent } from "@/lib/planner-events";
import { cn } from "@/lib/utils/cn";

export function EventPlanningFee({ event }: { event: PlannerEvent }) {
  const summary = feeSummary(event), currency = event.planningFeeCurrency || event.currency || "NGN";
  const [open, setOpen] = useState(false), [fee, setFee] = useState(""), [paid, setPaid] = useState(""), [error, setError] = useState("");
  function save(form: FormEvent) {
    form.preventDefault();
    try { savePlanningFee(event.id, Number(fee), Number(paid)); setOpen(false); }
    catch (problem) { setError(problem instanceof Error ? problem.message : "Your fee could not be saved. Please try again."); }
  }
  const paidInFull = summary.total > 0 && summary.balance < 0.005;
  const state = paidInFull ? "Paid in full" : summary.paid > 0 ? "Partially paid" : summary.total > 0 ? "Awaiting payment" : "Fee not set";
  return <section aria-label="Your planning fee" className="min-w-0 rounded-lg border border-border-subtle bg-white px-3 py-2.5">
    <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5">
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
        <h2 className="text-sm font-semibold">Your planning fee</h2>
        <span className={cn("inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium", paidInFull ? "bg-[#ecf6ef] text-[#306747]" : "bg-background-subtle text-text-secondary")}>
          {paidInFull && <Check className="size-3" aria-hidden="true" />}{state}
        </span>
      </div>
      <div className="ml-auto flex items-center gap-1">
        <Dialog.Root open={open} onOpenChange={next => {
          if (next) {
            setFee(String(summary.total));
            setPaid(String(summary.paid));
            setError("");
          }
          setOpen(next);
        }}>
          <Dialog.Trigger asChild>
            <Button type="button" size="sm" variant="ghost" disabled={isEventCancelled(event)} className="bg-background-subtle px-2" leadingIcon={<Pencil className="size-3.5" aria-hidden="true" />}>Edit fee &amp; paid</Button>
          </Dialog.Trigger>
          <Dialog.Portal>
            <Dialog.Overlay className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm" />
            <Dialog.Content className="fixed left-1/2 top-1/2 z-50 w-[calc(100vw-2rem)] max-w-md -translate-x-1/2 -translate-y-1/2 rounded-2xl bg-white p-6 shadow-xl">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <Dialog.Title className="text-lg font-semibold">Your planning fee</Dialog.Title>
                  <Dialog.Description className="mt-2 text-sm leading-6 text-text-secondary">Update your agreed fee and the total you’ve received. This is separate from the event budget.</Dialog.Description>
                </div>
                <Dialog.Close asChild><button type="button" aria-label="Close planning fee editor" className="flex size-8 shrink-0 items-center justify-center rounded-lg hover:bg-background-subtle"><X className="size-4" /></button></Dialog.Close>
              </div>
              <form onSubmit={save} className="mt-5 space-y-4">
                <Input label={`Agreed fee (${currency})`} type="number" min="0" step="0.01" required value={fee} onChange={e => { setFee(e.target.value); setError(""); }} />
                <Input label={`Total paid (${currency})`} type="number" min="0" step="0.01" required value={paid} onChange={e => { setPaid(e.target.value); setError(""); }} />
                <p className="text-xs text-text-secondary">Include any payments already recorded on your invoices.</p>
                {error && <p role="alert" className="text-sm text-error">{error}</p>}
                <div className="flex justify-end gap-2 border-t border-border-subtle pt-4">
                  <Dialog.Close asChild><Button type="button" variant="outline">Cancel</Button></Dialog.Close>
                  <Button type="submit">Save fee &amp; paid</Button>
                </div>
              </form>
            </Dialog.Content>
          </Dialog.Portal>
        </Dialog.Root>
        <ActionMenu label="Planning fee actions" triggerClassName="size-8" items={[{ label: "View invoices", icon: <ReceiptText />, href: "/planner/invoices" }]} />
      </div>
    </div>
    <dl className="mt-2 grid grid-cols-3 gap-2">
      {[
        { label: "Agreed fee", amount: summary.total },
        { label: "Total paid", amount: summary.paid, settled: paidInFull },
        { label: "Balance left", amount: summary.balance },
      ].map(({ label, amount, settled }) => <div key={label} className="min-w-0">
        <dt className="text-xs leading-4 text-text-secondary">{label}</dt>
        <dd className={cn("mt-0.5 text-sm font-semibold tabular-nums [overflow-wrap:anywhere]", settled && "text-[#306747]")}>{formatBudgetMoney(amount, currency)}</dd>
      </div>)}
    </dl>
  </section>;
}
