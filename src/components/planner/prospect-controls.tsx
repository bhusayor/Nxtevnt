"use client";

import { useState } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { BuyCreditsButton, CreditCost } from "./credit-action";
import { clearCreditDraft, creditDraftKey, readCreditDraft } from "@/lib/credit-return";
import { X } from "@/components/ui/icons";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { leadStatuses, closeProspect, convertProspect, type LeadStatus } from "@/lib/planner-prospects";
import { useCreditBalance } from "@/lib/planner-credits";
import type { PlannerEvent } from "@/lib/planner-events";
import { cn } from "@/lib/utils/cn";

export function LeadStatusToggle({ value, onChange, disabled }: { value: LeadStatus; onChange: (value: LeadStatus) => void; disabled?: boolean }) {
  return <div role="group" aria-label="Lead status" className="grid grid-cols-3 gap-1 rounded-xl border border-border-subtle bg-[#f4f6f4] p-1">{leadStatuses.map(status => <button key={status.value} type="button" disabled={disabled} aria-pressed={value === status.value} onClick={() => onChange(status.value)} className={cn("min-h-9 rounded-lg px-2 text-xs font-semibold transition-colors disabled:opacity-50", value === status.value ? "bg-brand-primary text-white shadow-sm" : "text-text-secondary hover:bg-white")}>{status.label}</button>)}</div>;
}
export function ProspectActionDialog({ event, action, onClose, onConverted, resumeConversion = false }: {
  event: PlannerEvent;
  action: "convert" | "close";
  onClose: () => void;
  onConverted?: () => void;
  resumeConversion?: boolean;
}) {
  const key = creditDraftKey("convert", event.id);
  const [draft] = useState(() => resumeConversion ? readCreditDraft<{ date: string; tier: string }>(key) : null);
  const [date, setDate] = useState(draft?.date ?? event.date);
  const [tier, setTier] = useState(draft?.tier === "premium" ? "premium" : "standard");
  const [reason, setReason] = useState("");
  const [error, setError] = useState("");
  const credits = useCreditBalance();
  const converting = action === "convert";
  const required = tier === "premium" ? 2 : 1;

  function close() {
    if (converting) clearCreditDraft(key);
    onClose();
  }

  function submit() {
    try {
      if (converting) {
        convertProspect(event.id, date, tier as "standard" | "premium");
        onConverted?.();
      } else closeProspect(event.id, reason);
      close();
    } catch (problem) {
      setError(problem instanceof Error ? problem.message : "This change could not be saved.");
    }
  }
  return <Dialog.Root open onOpenChange={open => { if (!open) close(); }}>
    <Dialog.Portal>
      <Dialog.Overlay className="fixed inset-0 z-50 bg-[#10231a]/45 backdrop-blur-[2px]" />
      <Dialog.Content className="fixed left-1/2 top-1/2 z-50 max-h-[calc(100dvh-2rem)] w-[calc(100vw-2rem)] max-w-lg -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl">
        <div className="flex items-start justify-between gap-3">
          <Dialog.Title className="text-xl font-semibold">{converting ? "Ready to make it an event?" : "Not proceeding?"}</Dialog.Title>
          <Dialog.Close asChild><button type="button" aria-label="Close" className="flex size-8 items-center justify-center rounded-lg hover:bg-background-subtle"><X className="size-4" /></button></Dialog.Close>
        </div>
        <Dialog.Description className="mt-2 text-sm leading-6 text-text-secondary">{converting ? "Your prospect becomes a full event on this same page. All notes, proposals, invoices and answers stay with it." : "Close this lead and remove it from your open pipeline. Its page and information stay available, and you can reopen it."}</Dialog.Description>
        <div className="mt-5 space-y-4">
          {converting ? <>
            <Input label="Confirmed event date" type="date" required value={date} onChange={e => setDate(e.target.value)} />
            <Select label="Event plan" value={tier} onValueChange={setTier} options={[{ value: "standard", label: "Standard · 1 credit" }, { value: "premium", label: "Premium · 2 credits" }]} />
            <CreditCost required={required} balance={credits} />
          </> : <Input label="Reason" optional value={reason} onChange={e => setReason(e.target.value)} placeholder="e.g. Client’s plans changed" />}
          {error && <p role="alert" className="text-sm text-error">{error}</p>}
          <div className="flex flex-wrap justify-end gap-2">
            <Button type="button" variant="outline" onClick={close}>Cancel</Button>
            {converting && credits < required
              ? <BuyCreditsButton returnTo={`/planner/events/${encodeURIComponent(event.id)}?action=convert`} onError={setError} prepare={() => window.sessionStorage.setItem(key, JSON.stringify({ date, tier }))} />
              : <Button type="button" variant={converting ? "primary" : "destructive"} disabled={converting && !date} onClick={submit}>{converting ? "Convert to an event" : "Close lead"}</Button>}
          </div>
        </div>
      </Dialog.Content>
    </Dialog.Portal>
  </Dialog.Root>;
}
