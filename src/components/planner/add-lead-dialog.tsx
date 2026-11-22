"use client";

import { useId, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import * as Dialog from "@radix-ui/react-dialog";
import { BriefcaseBusiness, Globe2, Heart, Instagram, Music2, Phone, Plus, Search, UsersRound, WhatsApp, X, LayoutGrid, Pencil } from "@/components/ui/icons";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { currencies } from "@/lib/planner-budget";
import { usePlannerClients } from "@/lib/planner-clients";
import type { PlannerEvent } from "@/lib/planner-events";
import { emptyLeadDraft, leadDraftFromEvent, saveProspect, type LeadDraft } from "@/lib/planner-prospects";
import { cn } from "@/lib/utils/cn";
import { LeadStatusToggle } from "./prospect-controls";
import { EnquiryLinkSettings } from "./enquiry-link-settings";

export function LeadEventTypeChips({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  return <div role="group" aria-label="Event type" className="grid grid-cols-4 gap-2">{[{ value: "Wedding", icon: Heart, tone: "text-[#a95b76] bg-[#fff1f5]" }, { value: "Corporate", icon: BriefcaseBusiness, tone: "text-[#4c7b9a] bg-[#eef6ff]" }, { value: "Party", icon: Music2, tone: "text-[#8b7534] bg-[#fff8e7]" }, { value: "Others", icon: LayoutGrid, tone: "text-[#657a68] bg-[#edf6ed]" }].map(option => <button key={option.value} type="button" aria-pressed={value === option.value} onClick={() => onChange(option.value)} className={cn("flex min-h-11 items-center justify-center gap-1.5 rounded-xl border px-2 text-xs font-semibold transition-colors", option.tone, value === option.value ? "border-current ring-1 ring-current/10" : "border-transparent hover:border-current/30")}><option.icon className="size-3.5" />{option.value}</button>)}</div>;
}

function LeadEditor({ event, onClose }: { event?: PlannerEvent; onClose: () => void }) {
  const router = useRouter(), clients = usePlannerClients(), clientListId = useId();
  const [value, setValue] = useState<LeadDraft>(() => event ? leadDraftFromEvent(event) : emptyLeadDraft());
  const [error, setError] = useState("");
  const update = (patch: Partial<LeadDraft>) => setValue(current => ({ ...current, ...patch }));
  function submit(formEvent: FormEvent) {
    formEvent.preventDefault();
    try { const saved = saveProspect(value, event?.id); onClose(); if (!event) router.push(`/planner/events/${saved.id}`); }
    catch (problem) { setError(problem instanceof Error ? problem.message : "This lead could not be saved."); }
  }
  return <><header className="flex items-start justify-between gap-4 border-b border-border-subtle bg-[#f7faf7] px-6 py-5"><div><p className="text-[11px] font-semibold uppercase tracking-[.15em] text-[#ab854b]">From possibility to celebration</p><Dialog.Title className="mt-1 text-xl font-semibold">{event ? "Edit prospect" : "Add lead"}</Dialog.Title><Dialog.Description className="mt-2 text-sm leading-6 text-text-secondary">A place to start the conversation. Free to add, with no credit used until you convert it to an event.</Dialog.Description></div><Dialog.Close asChild><button type="button" aria-label="Close add lead" className="flex size-9 shrink-0 items-center justify-center rounded-lg hover:bg-white"><X className="size-5" /></button></Dialog.Close></header>
    <form id="lead-editor" onSubmit={submit} className="min-h-0 flex-1 space-y-6 overflow-y-auto px-6 py-6">
      {!event && <EnquiryLinkSettings />}
      <Input label="Event name" required value={value.name} onChange={e => update({ name: e.target.value })} placeholder="e.g. Ngozi’s traditional wedding" maxLength={160} />
      <section className="space-y-3"><Input label="Client" list={clientListId} autoComplete="off" value={value.clientName} onChange={e => { const client = clients.find(client => client.name === e.target.value); update({ clientName: e.target.value, clientId: client?.id || "", email: client?.email || "", phone: client?.phone || "" }); }} placeholder="Search clients or type a new name" /><datalist id={clientListId}>{clients.map(client => <option key={client.id} value={client.name}>{client.email}</option>)}</datalist><div className="grid gap-3 sm:grid-cols-2"><Input label="Client email" type="email" value={value.email} onChange={e => update({ email: e.target.value })} placeholder="Optional" /><Input label="Client phone" type="tel" value={value.phone} onChange={e => update({ phone: e.target.value })} placeholder="Optional" /></div><Switch label="Invite them to NXTEVNT" description="Prepare a client invitation when their details are ready." checked={value.inviteClient} onCheckedChange={inviteClient => update({ inviteClient })} className="rounded-xl bg-[#f7f9f7] p-3 [&_label]:text-xs [&_p]:text-xs" /></section>
      <section className="space-y-2"><p className="text-sm font-medium">Event type</p><LeadEventTypeChips value={value.type} onChange={type => update({ type })} />{value.type === "Others" && <Input label="What kind of event?" value={value.otherType} onChange={e => update({ otherType: e.target.value })} placeholder="e.g. Traditional wedding" />}</section>
      <section className="space-y-2"><p className="text-sm font-medium">Lead status</p><LeadStatusToggle value={value.status} onChange={status => update({ status })} /></section>
      <div className="grid gap-4 sm:grid-cols-2"><Input label="Pending date" value={value.pendingDate} onChange={e => update({ pendingDate: e.target.value })} placeholder="e.g. March 2027 or 2027-03-15" helperText="A rough date is fine. Confirm it when you convert." /><Select label="Currency" value={value.currency} onValueChange={currency => update({ currency })} options={currencies.map(currency => ({ value: currency.code, label: currency.code }))} /></div>
      <Input label={`Client’s estimated budget (${value.currency})`} type="number" min={0} step="0.01" value={value.budget} onChange={e => update({ budget: e.target.value })} placeholder="The budget for the whole event" />
      <section className="rounded-2xl border border-[#d8e4d8] bg-linear-to-br from-[#f1f7ed] via-[#f8fbf6] to-[#fcf8ef] p-5"><p className="text-[10px] font-bold uppercase tracking-[.16em] text-[#8b713b]">Your work, valued</p><label className="mt-2 block text-sm font-semibold" htmlFor={`${clientListId}-fee`}>Your planning fee</label><div className="mt-3 flex items-center gap-3 rounded-xl border border-[#d3dfd0] bg-white/80 px-4 py-2"><span className="text-xs font-semibold text-[#8b713b]">{value.currency}</span><input id={`${clientListId}-fee`} type="number" min={0} step="0.01" value={value.fee} onChange={e => update({ fee: e.target.value })} placeholder="0.00" className="h-10 w-full min-w-0 bg-transparent text-2xl font-semibold tabular-nums tracking-tight outline-none" /></div><p className="mt-2 text-xs leading-5 text-text-secondary">Your fee is separate from the client’s event budget. Invoices and fee payments will stay connected here.</p></section>
      <Input label="Location" value={value.location} onChange={e => update({ location: e.target.value })} placeholder="City, country or venue, if known" />
      <section className="space-y-2"><Input label="Guest count" type="number" min={1} step={1} value={value.guests} onChange={e => update({ guests: e.target.value })} placeholder="How many people?" /><div className="flex gap-2">{[100, 250, 500].map(count => <button key={count} type="button" aria-pressed={value.guests === String(count)} onClick={() => update({ guests: value.guests === String(count) ? "" : String(count) })} className={cn("min-h-8 rounded-full border px-3 text-xs font-semibold", value.guests === String(count) ? "border-brand-primary bg-brand-primary text-white" : "border-border-subtle text-text-secondary hover:border-brand-primary")}>{count}</button>)}</div></section>
      <section className="space-y-2"><p className="text-sm font-medium">How they found you</p><div className="flex flex-wrap gap-2">{[{ label: "Instagram", icon: Instagram }, { label: "WhatsApp", icon: WhatsApp }, { label: "Call", icon: Phone }, { label: "Referral", icon: UsersRound }, { label: "Google", icon: Search }, { label: "Website", icon: Globe2 }, { label: "Other", icon: Plus }].map(source => <button key={source.label} type="button" aria-pressed={value.foundVia === source.label} onClick={() => update({ foundVia: value.foundVia === source.label ? "" : source.label })} className={cn("inline-flex min-h-9 items-center gap-1.5 rounded-full border px-3 text-xs font-medium", value.foundVia === source.label ? "border-[#aac9b6] bg-[#edf5ee] text-brand-primary" : "border-border-subtle hover:bg-background-subtle")}><source.icon className="size-3.5" />{source.label}</button>)}</div></section>
      <Textarea label="Notes" rows={3} maxLength={5000} value={value.notes} onChange={e => update({ notes: e.target.value })} placeholder="The first conversation, priorities, anything worth remembering…" />{error && <p role="alert" className="rounded-xl bg-error-soft px-4 py-3 text-sm text-error">{error}</p>}
    </form><footer className="flex items-center justify-between gap-3 border-t border-border-subtle px-6 py-4"><span className="text-xs text-text-tertiary">Only the event name is required.</span><div className="flex gap-2"><Button type="button" variant="outline" onClick={onClose}>Cancel</Button><Button type="submit" form="lead-editor">{event ? "Save changes" : "Save lead · Free"}</Button></div></footer></>;
}
export function AddLeadDialog({ event }: { event?: PlannerEvent } = {}) {
  const [open, setOpen] = useState(false);
  return <Dialog.Root open={open} onOpenChange={setOpen}><Dialog.Trigger asChild><Button type="button" variant="outline" leadingIcon={event ? <Pencil className="size-4" /> : <Plus className="size-4" />}>{event ? "Edit details" : "Add lead"}</Button></Dialog.Trigger><Dialog.Portal><Dialog.Overlay className="fixed inset-0 z-50 bg-[#10231a]/45 backdrop-blur-[2px]" /><Dialog.Content className="fixed inset-y-0 right-0 z-50 flex w-full max-w-xl flex-col border-l border-border-subtle bg-white shadow-2xl focus:outline-none">{open && <LeadEditor event={event} onClose={() => setOpen(false)} />}</Dialog.Content></Dialog.Portal></Dialog.Root>;
}
