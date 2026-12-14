"use client";

import { useState, type FormEvent, type ReactNode } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { Mail, Pencil, Phone, UserRound, X } from "@/components/ui/icons";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { updatePlannerClientContact, type PlannerClient } from "@/lib/planner-clients";

export function EventOverviewFact({ label, icon: Icon, children, action }: {
  label: string;
  icon: typeof UserRound;
  children: ReactNode;
  action?: ReactNode;
}) {
  return <div className="relative flex min-h-16 min-w-0 items-start gap-2 bg-white px-2.5 py-2.5 @md:px-3">
    <span className="grid size-6 shrink-0 place-items-center rounded-md bg-[#ecf6ef] text-[#377151]"><Icon className="size-3.5" aria-hidden="true" /></span>
    <dl className="min-w-0 flex-1">
      <dt className={action ? "pr-6 text-xs leading-4 text-text-secondary" : "text-xs leading-4 text-text-secondary"}>{label}</dt>
      <dd className="mt-0.5 text-xs font-semibold leading-5 [overflow-wrap:anywhere] @md:text-sm">{children}</dd>
    </dl>
    {action}
  </div>;
}

export function EventClientDetails({ client, name }: { client?: PlannerClient; name: string }) {
  const [open, setOpen] = useState(false);
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [error, setError] = useState("");

  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!client) return;
    try { updatePlannerClientContact(client, { email, phone }); setOpen(false); }
    catch (failure) { setError(failure instanceof Error ? failure.message : "Couldn’t save these contact details. Please try again."); }
  }

  const editContact = client && <Dialog.Root open={open} onOpenChange={(next) => { if (next) { setEmail(client.email || ""); setPhone(client.phone || ""); setError(""); } setOpen(next); }}>
        <Dialog.Trigger asChild><button type="button" aria-label="Edit client contact details" title="Edit client contact details" className="absolute top-1.5 right-1.5 grid size-6 place-items-center rounded-md text-text-secondary hover:bg-background-subtle focus-visible:outline-2 focus-visible:outline-brand-primary"><Pencil className="size-3" aria-hidden="true" /></button></Dialog.Trigger>
        <Dialog.Portal><Dialog.Overlay className="fixed inset-0 z-50 bg-[#10231a]/55 backdrop-blur-[2px]" /><Dialog.Content className="fixed left-1/2 top-1/2 z-50 max-h-[90dvh] w-[calc(100vw-2rem)] max-w-md -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-2xl border border-border-subtle bg-white p-5 shadow-[var(--shadow-lg)] focus:outline-none sm:p-6">
          <div className="flex items-start justify-between gap-3"><div><Dialog.Title className="text-lg font-semibold">Client contact details</Dialog.Title><Dialog.Description className="mt-2 text-sm leading-6 text-text-secondary">Update how to reach {client.name}. These details are shared across their events.</Dialog.Description></div><Dialog.Close asChild><button type="button" aria-label="Close contact editor" className="flex size-9 shrink-0 items-center justify-center rounded-lg hover:bg-background-subtle"><X className="size-4" aria-hidden="true" /></button></Dialog.Close></div>
          <form onSubmit={save} className="mt-5 space-y-4"><Input label="Contact number" type="tel" autoComplete="tel" placeholder="e.g. +234 801 234 5678" optional value={phone} onChange={(event) => { setPhone(event.target.value); setError(""); }} /><Input label="Email address" type="email" autoComplete="email" optional value={email} onChange={(event) => { setEmail(event.target.value); setError(""); }} />{error && <p role="alert" className="text-sm text-error">{error}</p>}<div className="flex justify-end gap-2 border-t border-border-subtle pt-4"><Dialog.Close asChild><Button type="button" variant="ghost">Cancel</Button></Dialog.Close><Button type="submit">Save details</Button></div></form>
        </Dialog.Content></Dialog.Portal>
      </Dialog.Root>;

  return <>
    <EventOverviewFact label="Client & host" icon={UserRound} action={editContact}>{client?.name || name || "Not added yet"}</EventOverviewFact>
    {[
      { label: "Phone number", icon: Phone, value: client?.phone, href: client?.phone ? `tel:${client.phone.replace(/[^+\d]/g, "")}` : undefined },
      { label: "Email address", icon: Mail, value: client?.email, href: client?.email ? `mailto:${client.email}` : undefined },
    ].map(({ label, icon, value, href }) => <EventOverviewFact key={label} label={label} icon={icon}>
      {value ? <a href={href} className="rounded-sm hover:text-brand-primary hover:underline focus-visible:outline-2 focus-visible:outline-brand-primary">{value}</a> : "Not added yet"}
    </EventOverviewFact>)}
  </>;
}
