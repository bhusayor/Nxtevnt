"use client";

import { useState } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import Link from "next/link";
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
export function ProspectActionDialog({ event, action, onClose, onConverted }: { event: PlannerEvent; action: "convert" | "close"; onClose: () => void; onConverted?: () => void }) {
  const [date, setDate] = useState(event.date);
  const [tier, setTier] = useState("standard");
  const [reason, setReason] = useState("");
  const [error, setError] = useState("");
  const credits = useCreditBalance();
  const required = tier === "premium" ? 2 : 1;
  function submit() {
    try { if (action === "close") closeProspect(event.id, reason); else { convertProspect(event.id, date, tier as "standard" | "premium"); onConverted?.(); } onClose(); }
    catch (problem) { setError(problem instanceof Error ? problem.message : "This change could not be saved."); }
  }
  return <Dialog.Root open onOpenChange={open => { if (!open) onClose(); }}><Dialog.Portal><Dialog.Overlay className="fixed inset-0 z-50 bg-[#10231a]/45 backdrop-blur-[2px]" /><Dialog.Content className="fixed left-1/2 top-1/2 z-50 w-[calc(100vw-2rem)] max-w-lg -translate-x-1/2 -translate-y-1/2 rounded-2xl bg-white p-6 shadow-2xl"><div className="flex items-start justify-between gap-3"><Dialog.Title className="text-xl font-semibold">{action === "convert" ? "Ready to make it an event?" : "Not proceeding?"}</Dialog.Title><Dialog.Close asChild><button aria-label="Close" className="flex size-8 items-center justify-center rounded-lg hover:bg-background-subtle"><X className="size-4" /></button></Dialog.Close></div><Dialog.Description className="mt-2 text-sm leading-6 text-text-secondary">{action === "convert" ? "Your prospect becomes a full event on this same page. All notes, proposals, invoices and answers stay with it." : "Close this lead and remove it from your open pipeline. Its page and information stay available, and you can reopen it."}</Dialog.Description><div className="mt-5 space-y-4">{action === "convert" ? <><Input label="Confirmed event date" type="date" required value={date} onChange={e => setDate(e.target.value)} /><Select label="Event plan" value={tier} onValueChange={setTier} options={[{ value: "standard", label: "Standard · 1 credit" }, { value: "premium", label: "Premium · 2 credits" }]} /><p className="rounded-xl bg-[#f3f7f3] px-4 py-3 text-sm text-brand-primary">{credits} credits available · Uses {required} {required === 1 ? "credit" : "credits"}</p>{credits < required && <Link href="/planner/credits" className="text-sm font-semibold text-brand-primary underline">Get event credits</Link>}</> : <Input label="Reason" optional value={reason} onChange={e => setReason(e.target.value)} placeholder="e.g. Client’s plans changed" />}{error && <p role="alert" className="text-sm text-error">{error}</p>}<div className="flex justify-end gap-2"><Button variant="outline" onClick={onClose}>Cancel</Button><Button variant={action === "close" ? "destructive" : "primary"} disabled={action === "convert" && (!date || credits < required)} onClick={submit}>{action === "convert" ? "Convert to an event" : "Close lead"}</Button></div></div></Dialog.Content></Dialog.Portal></Dialog.Root>;
}
