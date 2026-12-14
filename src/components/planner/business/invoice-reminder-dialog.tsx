"use client";

import { useState } from "react";
import { Mail, WhatsApp } from "@/components/ui/icons";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { budgetToday, formatBudgetMoney } from "@/lib/planner-budget";
import { formatShortEventDate } from "@/lib/planner-events";
import { usePlannerClients } from "@/lib/planner-clients";
import type { EarningsBalanceRow } from "@/lib/planner-earnings";
import { reminderDraftUrl, reminderDue, saveInvoiceReminder, validReminderDestination, type InvoiceReminder, type ReminderChannel } from "@/lib/invoice-reminders";
import { ServiceDialog } from "../guest-services/service-ui";

export function InvoiceReminderDialog({ row, initial, close }: { row: EarningsBalanceRow; initial?: InvoiceReminder; close: () => void }) {
  const clients = usePlannerClients();
  const recipient = row.due[0]?.recipient ?? row.client;
  const savedClient = clients.find(client => client.id === recipient.clientId || client.name.toLowerCase() === recipient.name.toLowerCase());
  const [email, setEmail] = useState(initial?.channel === "Email" ? initial.destination : recipient.email || savedClient?.email || "");
  const [phone, setPhone] = useState(initial?.channel === "WhatsApp" ? initial.destination : recipient.phone || savedClient?.phone || "");
  const [channel, setChannel] = useState<ReminderChannel>(initial?.channel || (email || !phone ? "Email" : "WhatsApp"));
  const [dueOn, setDueOn] = useState(initial?.dueOn || "");
  const [enabled, setEnabled] = useState(initial?.enabled ?? false);
  const [notice, setNotice] = useState(""), [error, setError] = useState("");
  const today = budgetToday();
  const due = reminderDue(row, dueOn);
  const next = due[0], destination = channel === "Email" ? email : phone;
  const validContact = validReminderDestination(channel, destination);
  const canEnable = validContact && due.some(item => item.dueOn >= today);
  const subject = `Payment reminder · ${row.title}`;
  const body = `Hi ${recipient.name || "there"}, a friendly reminder about ${row.title}. ${next ? `${formatBudgetMoney(next.amount, row.currency)} is due ${formatShortEventDate(next.dueOn)}.` : `The current balance is ${formatBudgetMoney(row.balance, row.currency)}.`} Please get in touch if you have any questions.`;
  const ready = initial?.enabled ? (initial.runs ?? []).flatMap(run => {
    const payment = due.find(item => item.dueOn === run.dueOn && item.dueOn >= today && run.id === `${item.id}:${item.dueOn}:${run.scheduledOn}`);
    return payment && run.channel === initial.channel && run.destination === initial.destination ? [{ run, payment }] : [];
  }) : [];

  function save() {
    try {
      saveInvoiceReminder(row, { channel, destination: destination.trim(), enabled, enabledOn: today, dueOn }, today);
      setNotice(enabled ? "Automatic reminders are set." : "Reminder settings saved."); setError("");
    } catch (problem) { setError(problem instanceof Error ? problem.message : "Reminder settings could not be saved."); }
  }

  return <ServiceDialog title="Send reminder" description={row.title} onClose={close}>
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-background-subtle p-3.5 text-sm"><p>Balance <strong className="ml-1">{formatBudgetMoney(row.balance, row.currency)}</strong></p>{next && <p className="text-xs text-text-secondary">Due {formatShortEventDate(next.dueOn)}</p>}</div>
      {!row.due.length && <Input type="date" label="Due date" optional value={dueOn} onChange={e => { setDueOn(e.target.value); setNotice(""); }} />}
      <Select label="Channel" value={channel} onValueChange={value => { setChannel(value as ReminderChannel); setNotice(""); }} options={[{ value: "Email", label: "Email" }, { value: "WhatsApp", label: "WhatsApp" }]} />
      {channel === "Email" ? <Input type="email" label="Email address" value={email} onChange={e => { setEmail(e.target.value); setNotice(""); }} /> : <Input type="tel" label="WhatsApp number" placeholder="+234…" value={phone} onChange={e => { setPhone(e.target.value); setNotice(""); }} />}
      <section aria-label="Reminder message" className="rounded-xl border border-border-subtle p-3 text-xs leading-6 text-text-secondary">
        <p className="font-semibold text-text-primary">Message preview</p><p>{body}</p>
      </section>
      <div className="rounded-xl border border-border-subtle p-3">
        <Switch label="Automatic reminders" description="Three days before each payment is due and again on the due date." checked={enabled} disabled={!enabled && !canEnable} onCheckedChange={value => { setEnabled(value); setNotice(""); }} />
        {!canEnable && <p className="mt-2 text-xs text-text-secondary">{!validContact ? `Add a valid ${channel === "Email" ? "email address" : "WhatsApp number with country code"} to turn this on.` : "Add an upcoming due date to turn this on."}</p>}
        <p className="mt-2 text-xs text-text-secondary">Scheduled reminders appear here. Open a draft to send it from your messaging app.</p>
        {!!ready.length && <ul className="mt-2 divide-y divide-border-subtle rounded-lg bg-brand-secondary px-3 text-xs text-brand-primary">
          {ready.map(({ run, payment }) => {
            const name = payment.recipient?.name || recipient.name || "there";
            const message = `Hi ${name}, a friendly reminder about ${row.title}. ${formatBudgetMoney(payment.amount, row.currency)} is due ${formatShortEventDate(payment.dueOn)}. Please get in touch if you have any questions.`;
            return <li key={run.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
              <span>Scheduled for {formatShortEventDate(run.scheduledOn)} · Payment due {formatShortEventDate(payment.dueOn)}</span>
              <a className="font-semibold underline underline-offset-2" href={reminderDraftUrl(run.channel, run.destination, subject, message)} target={run.channel === "WhatsApp" ? "_blank" : undefined} rel="noopener noreferrer">Open {run.channel === "Email" ? "email" : "WhatsApp"} draft</a>
            </li>;
          })}
        </ul>}
      </div>
      {error && <p role="alert" className="text-xs text-error">{error}</p>}
      {notice && <p role="status" className="text-xs text-brand-primary">{notice}</p>}
      <div className="flex flex-wrap justify-end gap-2">
        <Button type="button" size="sm" variant="outline" onClick={save}>Save reminder settings</Button>
        {validContact ? <a className={buttonVariants({ size: "sm" })} href={reminderDraftUrl(channel, destination, subject, body)} target={channel === "WhatsApp" ? "_blank" : undefined} rel="noopener noreferrer">{channel === "Email" ? <Mail className="size-4" /> : <WhatsApp className="size-4" />}Open {channel === "Email" ? "email" : "WhatsApp"}</a> : <Button type="button" size="sm" disabled>Open {channel === "Email" ? "email" : "WhatsApp"}</Button>}
      </div>
    </div>
  </ServiceDialog>;
}
