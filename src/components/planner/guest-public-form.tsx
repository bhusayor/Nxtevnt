"use client";

import Image from "next/image";
import { collectBranding, collectFormData, guestCollectForms, updateCollectForm } from "@/lib/guest-collect-forms";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { guestWorkspaceData, type GuestWorkspaceData, type GuestQuestion } from "@/lib/event-guests";
import { updatePlannerEvent, usePlannerEvents } from "@/lib/planner-events";

type Kind = "collect" | "rsvp";
type Question = GuestQuestion | GuestWorkspaceData["rsvpForm"]["questions"][number];

export function GuestPublicForm({ id, kind, formId = "default" }: { id: string; kind: Kind; formId?: string }) {
  const event = usePlannerEvents().find((item) => item.id === id);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [message, setMessage] = useState("");
  const [sent, setSent] = useState(false);
  if (!event) return <main className="mx-auto flex min-h-dvh max-w-xl items-center justify-center p-6"><div className="rounded-2xl border border-border-subtle bg-white p-8 text-center"><h1 className="text-xl font-semibold">Form unavailable</h1><p className="mt-2 text-sm text-text-secondary">Open this link in the browser where the event is saved.</p></div></main>;

  const workspaceData = guestWorkspaceData(event.guestWorkspace);
  if (kind === "collect" && !guestCollectForms(workspaceData).some(form => form.id === formId)) return <main className="p-8 text-center"><h1 className="text-xl font-semibold">Form unavailable</h1><p className="mt-2 text-sm text-text-secondary">This Collect form is no longer available.</p></main>;
  const data = kind === "collect" ? collectFormData(workspaceData, formId) : workspaceData;
  const branding = collectBranding(data.collector);
  const sections = kind === "collect" ? data.collector.sections : data.rsvpForm.sections;
  const questions: Question[] = kind === "collect" ? data.questions : data.rsvpForm.questions;
  const firstSection = sections[0]?.id;
  const closed = kind === "collect" && (data.collector.closed || Boolean(data.collector.closesOn && data.collector.closesOn < new Date().toISOString().slice(0, 10)));
  const answerFor = (pattern: RegExp) => questions.find((question) => pattern.test(question.label))?.id;

  function submit(submitEvent: FormEvent) {
    submitEvent.preventDefault();
    setMessage("");
    if (closed) { setMessage("This form is closed."); return; }
    const missing = questions.find((question) => question.required && !answers[question.id]?.trim());
    if (missing) { setMessage(`Please answer “${missing.label}”.`); return; }
    const name = answers[answerFor(/your name|full name/i) ?? ""]?.trim() ?? "";
    const phone = answers[answerFor(/phone|whatsapp/i) ?? ""]?.trim() ?? "";
    const email = answers[answerFor(/email/i) ?? ""]?.trim() ?? "";
    if (!name || (!phone && !email)) { setMessage("Add your name and a phone number or email."); return; }
    const adults = Math.max(0, Math.floor(Number(answers[answerFor(/adults/i) ?? ""] ?? 1) || 0));
    const children = Math.max(0, Math.floor(Number(answers[answerFor(/children/i) ?? ""] ?? 0) || 0));
    const extras = questions.filter((question) => !/your name|full name|phone|whatsapp|email|adults|children/i.test(question.label) && answers[question.id]?.trim()).map((question) => `${question.label}: ${answers[question.id].trim()}`);
    try {
    if (kind === "rsvp") {
      const reply = answers[answerFor(/will you be coming|attend/i) ?? ""];
      const rsvp = reply === "Yes" ? "coming" as const : reply === "No" ? "not-coming" as const : "maybe" as const;
      const existing = data.guests.find((guest) => (phone && guest.phone === phone) || (email && guest.email.toLowerCase() === email.toLowerCase()) || guest.name.toLowerCase() === name.toLowerCase());
      if (!existing) { setMessage("This form is for guests already on the list. Please contact the host."); return; }
      updatePlannerEvent(id, (current) => {
        const workspace = guestWorkspaceData(current.guestWorkspace);
        const patch = { rsvp, responseAt: new Date().toISOString(), responseChannel: "Collector" as const, adults, children, dietary: extras.join(" · ") };
        if (!workspace.guests.some(item => item.id === existing.id)) throw Error("This guest is no longer on the list. Please contact the host.");
        return { ...current, guestWorkspace: { ...workspace, guests: workspace.guests.map((item) => item.id === existing.id ? { ...item, ...patch } : item) } };
      });
    } else {
      updatePlannerEvent(id, (current) => {
        const workspace = guestWorkspaceData(current.guestWorkspace);
        return { ...current, guestWorkspace: updateCollectForm(workspace, formId, scoped => {
          if (scoped.collector.closed || scoped.collector.closesOn && scoped.collector.closesOn < new Date().toISOString().slice(0, 10)) throw Error("This form is closed.");
          return { ...scoped, collectorResponses: [{ id: crypto.randomUUID(), formId, name, phone, email, adults, children, answers: extras.join(" · "), receivedAt: new Date().toISOString(), status: "new" as const }, ...scoped.collectorResponses] };
        }) };
      });
    }
    setSent(true);
    } catch (problem) { setMessage(problem instanceof Error ? problem.message : "Your response could not be saved. Please try again."); }
  }

  return <main className="min-h-dvh bg-[linear-gradient(145deg,#f1f7f3,#fbfaf5)] px-4 py-8 text-text-primary sm:py-12"><div className="mx-auto max-w-xl overflow-hidden rounded-2xl border border-border-subtle bg-white shadow-[0_18px_60px_rgba(22,61,45,0.08)]"><header className="px-6 py-6" style={kind === "collect" ? { backgroundColor: `${branding.color}10`, borderTop: `5px solid ${branding.color}` } : { backgroundColor: "#edf3ef" }}>{kind === "collect" && branding.logo ? <Image unoptimized src={branding.logo} alt="Event logo" width={64} height={64} className="size-16 object-contain" /> : <span className="text-xs font-bold tracking-[0.14em]" style={{ color: kind === "collect" ? branding.color : "#255646" }}>NXTEVNT</span>}<h1 className="mt-3 text-2xl font-semibold leading-tight">{event.name}</h1><p className="mt-2 text-sm leading-6 text-text-secondary">{kind === "collect" ? data.collector.hostLine : "Please let us know if you can join us."}</p></header>{sent ? <div className="px-6 py-12 text-center"><h2 className="text-xl font-semibold">Thank you for responding</h2><p className="mt-2 text-sm text-text-secondary">Your details have been saved.</p></div> : <form onSubmit={submit} className="space-y-6 px-6 py-6">{sections.map((section, index) => <section key={section.id}><h2 className="mb-4 border-b border-border-subtle pb-2 text-sm font-semibold">{index + 1}. {section.title}</h2><div className="space-y-4">{questions.filter((question) => (question.sectionId ?? firstSection) === section.id).map((question) => <label key={question.id} className="block"><span className="mb-1.5 block text-sm font-medium">{question.label}{question.required && <span className="text-error"> *</span>}</span>{question.type === "Long answer" ? <textarea value={answers[question.id] ?? ""} onChange={(changeEvent) => setAnswers({ ...answers, [question.id]: changeEvent.target.value })} className="min-h-24 w-full rounded-lg border border-border-default bg-white px-3 py-2 text-sm outline-none focus:border-brand-primary" /> : question.type === "Yes or no" ? <select value={answers[question.id] ?? ""} onChange={(changeEvent) => setAnswers({ ...answers, [question.id]: changeEvent.target.value })} className="h-10 w-full rounded-lg border border-border-default bg-white px-3 text-sm outline-none focus:border-brand-primary"><option value="">Choose</option><option value="Yes">Yes</option><option value="No">No</option></select> : <input value={answers[question.id] ?? ""} onChange={(changeEvent) => setAnswers({ ...answers, [question.id]: changeEvent.target.value })} type={/email/i.test(question.label) ? "email" : question.type === "Number" ? "number" : "text"} min={question.type === "Number" ? 0 : undefined} className="h-10 w-full rounded-lg border border-border-default bg-white px-3 text-sm outline-none focus:border-brand-primary" />}</label>)}</div></section>)}{message && <p role="alert" className="rounded-lg bg-error-soft px-3 py-2 text-sm text-error">{message}</p>}<Button type="submit" fullWidth disabled={closed} style={kind === "collect" ? { background: branding.color } : undefined}>{closed ? "Form closed" : kind === "collect" ? "Submit my details" : "Send RSVP"}</Button></form>}</div></main>;
}
