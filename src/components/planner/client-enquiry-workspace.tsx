"use client";

import { useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { getEnquiryReceipt } from "@/lib/planner-enquiry";
import { useBrowserReady, usePlannerEvents, updatePlannerEvent, type PlannerEvent } from "@/lib/planner-events";

function ClientEnquiryDetails({ event }: { event: PlannerEvent }) {
  const [editing, setEditing] = useState(false), [notice, setNotice] = useState("");
  const [value, setValue] = useState({ name: event.clientName, email: event.prospect?.clientEmail || "", phone: event.prospect?.clientPhone || "", location: event.location, pendingDate: event.prospect?.pendingDate || "", guests: event.guestCount });
  const questionnaire = event.questionnaires?.find(item => item.prospectPrivate);
  return <section className="mx-auto mb-8 max-w-6xl rounded-2xl border border-[#d7e4cf] bg-white p-6"><p className="text-xs font-semibold uppercase tracking-wider text-[#a28044]">Your enquiry</p><h1 className="mt-2 text-2xl font-semibold">{event.name}</h1><p className="mt-2 text-sm text-text-secondary">Your planner has your enquiry. You can return here to update your contact and event details.</p>{editing ? <form onSubmit={form => { form.preventDefault(); try {
    const token = window.sessionStorage.getItem("nxtevnt.client.enquiry"), receipt = token ? getEnquiryReceipt(token) : null;
    if (!receipt?.claimed || receipt.eventId !== event.id) throw Error("Open your enquiry from your client account.");
    if (!value.name.trim()) throw Error("Add your name.");
    if (!value.email.trim() && !value.phone.trim()) throw Error("Keep an email address or phone number so your planner can reply.");
    if (value.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.email)) throw Error("Enter a valid email.");
    if (value.guests && (!Number.isSafeInteger(Number(value.guests)) || Number(value.guests) < 1)) throw Error("Enter a whole guest count above zero.");
    updatePlannerEvent(event.id, current => ({ ...current, clientName: value.name.trim(), location: value.location.trim(), guestCount: value.guests, prospect: { ...current.prospect!, clientEmail: value.email.trim(), clientPhone: value.phone.trim(), pendingDate: value.pendingDate.trim() } })); setEditing(false); setNotice("Your details have been updated for your planner.");
  } catch (problem) { setNotice(problem instanceof Error ? problem.message : "Your details could not be saved."); } }} className="mt-5 grid gap-4 sm:grid-cols-2">{[["name", "Your name"], ["email", "Email"], ["phone", "Phone"], ["pendingDate", "Preferred date"], ["location", "Location"], ["guests", "Expected guests"]].map(([key, label]) => <Input key={key} label={label} value={value[key as keyof typeof value]} onChange={e => setValue({ ...value, [key]: e.target.value })} />)}<div className="flex gap-2 sm:col-span-2"><Button type="submit">Save details</Button><Button type="button" variant="outline" onClick={() => setEditing(false)}>Cancel</Button></div></form> : <><dl className="mt-5 grid gap-4 sm:grid-cols-3">{[["Event type", event.type], ["Preferred date", event.prospect?.pendingDate || "To be agreed"], ["Location", event.location || "To be agreed"], ["Expected guests", event.guestCount || "Not set"], ["Email", event.prospect?.clientEmail || "Not set"], ["Phone", event.prospect?.clientPhone || "Not set"]].map(([label, detail]) => <div key={label}><dt className="text-xs text-text-tertiary">{label}</dt><dd className="mt-1 text-sm font-medium">{detail}</dd></div>)}</dl><div className="mt-5 flex flex-wrap items-center gap-3"><Button variant="outline" onClick={() => setEditing(true)}>Update my details</Button>{questionnaire && questionnaire.status !== "submitted" && <Link href={`/enquiry/response/${questionnaire.responseToken}`} className="text-sm font-semibold text-brand-primary underline">Complete questionnaire</Link>}{questionnaire?.status === "submitted" && <p className="text-xs text-text-secondary">Questionnaire sent. Your answers are private to your planner.</p>}</div></>}{notice && <p role="status" className="mt-4 text-sm text-brand-primary">{notice}</p>}</section>;
}
export function ClientEnquiryWorkspace() {
  const ready = useBrowserReady(), events = usePlannerEvents();
  const token = ready ? window.sessionStorage.getItem("nxtevnt.client.enquiry") : null;
  const receipt = token ? getEnquiryReceipt(token) : null, event = receipt?.claimed ? events.find(event => event.id === receipt.eventId) : undefined;
  return event ? <ClientEnquiryDetails key={event.id} event={event} /> : null;
}
