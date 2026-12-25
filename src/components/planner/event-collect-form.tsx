"use client";
import { Input } from "@/components/ui/input";


import Image from "next/image";
import { collectBranding } from "@/lib/guest-collect-forms";
import { prepareEventImage } from "@/lib/event-images";
import { Switch } from "@/components/ui/switch";
import { useState } from "react";
import { ArrowDown, ArrowUp, Pencil, Plus, Send, Smartphone, Trash2 } from "@/components/ui/icons";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";
import { EventFormShareDialog } from "@/components/planner/event-form-share-dialog";
import type { PlannerEvent } from "@/lib/planner-events";
import type { GuestQuestion, GuestWorkspaceData } from "@/lib/event-guests";

type Props = {
  event: PlannerEvent;
  formId?: string;
  data: GuestWorkspaceData;
  save: (recipe: (current: GuestWorkspaceData) => GuestWorkspaceData) => void;
};

const questionTypes: GuestQuestion["type"][] = ["Short answer", "Long answer", "Yes or no"];

export function EventCollectForm({ event, data, save, formId }: Props) {
  const { collector, questions } = data;
  const sections = collector.sections;
  const firstSectionId = sections[0]?.id;
  const [shareOpen, setShareOpen] = useState(false);
  const [brandError, setBrandError] = useState("");
  const branding = collectBranding(collector);
  const savedBranding = { ...branding, color: collector.branding?.color || branding.color };
  async function uploadLogo(file?: File) {
    if (!file) return;
    setBrandError("");
    try { if (file.size > 2 * 1024 * 1024) throw Error("Choose a logo smaller than 2 MB."); const logo = await prepareEventImage(file, 130000); save(current => ({ ...current, collector: { ...current.collector, branding: { ...collectBranding(current.collector), logo } } })); }
    catch (problem) { setBrandError(problem instanceof Error ? problem.message : "Could not save the logo."); }
  }

  function borrowRsvpQuestions() {
    save((current) => {
      const existing = new Set(current.questions.map((question) => question.label.trim().toLowerCase()));
      const borrowed = current.rsvpForm.questions.filter((question) => !existing.has(question.label.trim().toLowerCase()));
      return {
        ...current,
        questions: [...current.questions, ...borrowed.map((question) => ({
          id: crypto.randomUUID(), sectionId: current.collector.sections[0]?.id, label: question.label,
          type: question.type === "Number" ? "Short answer" as const : question.type,
          required: question.required,
        }))],
      };
    });
  }

  function patchCollector(patch: Partial<GuestWorkspaceData["collector"]>) {
    save((current) => ({ ...current, collector: { ...current.collector, ...patch } }));
  }

  function addSection() {
    save((current) => ({
      ...current,
      collector: {
        ...current.collector,
        sections: [...current.collector.sections, { id: crypto.randomUUID(), title: "New section" }],
      },
    }));
  }

  function addQuestion(sectionId: string) {
    save((current) => ({
      ...current,
      questions: [...current.questions, { id: crypto.randomUUID(), sectionId, label: "New question", type: "Short answer", required: false }],
    }));
  }

  function updateQuestion(id: string, patch: Partial<GuestQuestion>) {
    save((current) => ({
      ...current,
      questions: current.questions.map((question) => question.id === id ? { ...question, ...patch } : question),
    }));
  }

  function moveQuestion(id: string, direction: -1 | 1) {
    save((current) => {
      const index = current.questions.findIndex((question) => question.id === id);
      if (index < 0) return current;
      const sectionId = current.questions[index].sectionId ?? current.collector.sections[0]?.id;
      const indexes = current.questions.flatMap((question, questionIndex) =>
        (question.sectionId ?? current.collector.sections[0]?.id) === sectionId ? [questionIndex] : [],
      );
      const next = indexes[indexes.indexOf(index) + direction];
      if (next === undefined) return current;
      const reordered = [...current.questions];
      [reordered[index], reordered[next]] = [reordered[next], reordered[index]];
      return { ...current, questions: reordered };
    });
  }

  return <div className="space-y-4">
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#dce7df] bg-[#f7faf8] px-4 py-3">
      <div>
        <p className="text-sm font-semibold text-brand-primary">{collector.closed ? "Collection paused" : "Ready to collect guest details"}</p>
        <p className="mt-0.5 text-sm text-text-secondary">{collector.closed ? "Reopen the form when you’re ready for more responses." : "Share this short form before sending invitations."}</p>
      </div>
      <div className="flex flex-wrap items-center gap-2"><Button size="sm" variant="outline" onClick={() => patchCollector({ closed: !collector.closed })}>{collector.closed ? "Reopen form" : "Close form"}</Button><Button size="sm" leadingIcon={<Send className="size-3.5" />} onClick={() => setShareOpen(true)}>Share collector</Button></div>
    </div>

    <section className="rounded-xl border border-border-subtle bg-white p-4"><div className="flex flex-wrap items-center justify-between gap-3"><div><h4 className="text-sm font-semibold">Form appearance</h4><p className="mt-1 text-sm text-text-secondary">A logo and a touch of colour, with a live preview below.</p></div><Switch label="Match guest website theme" checked={branding.matchWebsite} onCheckedChange={matchWebsite => patchCollector({ branding: { ...savedBranding, matchWebsite } })} /></div><div className="mt-4 flex flex-wrap items-center gap-4">{branding.logo && <Image unoptimized src={branding.logo} alt="Form logo" width={48} height={48} className="size-12 rounded-lg border border-border-subtle object-contain p-1" />}<label className="inline-flex cursor-pointer items-center rounded-lg border border-border-default px-3 py-2 text-sm font-semibold hover:bg-background-subtle">{branding.logo ? "Replace logo" : "Upload logo"}<input type="file" aria-label="Upload Collect logo" accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={e => { void uploadLogo(e.target.files?.[0]); e.target.value = ""; }} /></label>{branding.logo && <button type="button" onClick={() => patchCollector({ branding: { ...savedBranding, logo: "" } })} className="text-sm font-medium text-error">Remove logo</button>}<label className="flex items-center gap-2 text-sm font-medium"><input aria-label="Collect colour" type="color" value={branding.color} disabled={branding.matchWebsite} onChange={e => patchCollector({ branding: { ...branding, color: e.target.value } })} className="size-8 cursor-pointer rounded border border-border-default disabled:opacity-50" />{branding.matchWebsite ? "Website theme" : "Brand colour"}</label><span className="text-sm text-text-tertiary">JPG, PNG or WebP · up to 2 MB</span></div>{brandError && <p role="alert" className="mt-2 text-sm text-error">{brandError}</p>}</section>
    <div className="grid gap-3 sm:grid-cols-[180px_minmax(0,1fr)]">
      <label className="block text-sm font-semibold text-text-primary">Closes on
        <Input type="date" value={collector.closesOn} onChange={(event) => patchCollector({ closesOn: event.target.value })} className="mt-1 block h-9 w-full rounded-lg border border-border-default bg-white px-3 text-sm font-normal text-text-primary outline-none focus:border-brand-primary focus:ring-2 focus:ring-brand-primary/10" />
      </label>
      <label className="block text-sm font-semibold text-text-primary">A line from the host
        <input type="text" value={collector.hostLine} onChange={(event) => patchCollector({ hostLine: event.target.value })} placeholder="Invite guests to share their details" className="mt-1 block h-9 w-full rounded-lg border border-border-default bg-white px-3 text-sm font-normal text-text-primary outline-none focus:border-brand-primary focus:ring-2 focus:ring-brand-primary/10" />
      </label>
    </div>

    <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_290px]">
      <section className="min-w-0 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div><h4 className="text-sm font-semibold">Form questions</h4><p className="mt-0.5 text-sm text-text-secondary">{sections.length} {sections.length === 1 ? "section" : "sections"} · {questions.length} questions</p></div>
          <div className="flex items-center gap-2"><Button size="sm" variant="outline" onClick={borrowRsvpQuestions}>Borrow RSVP questions</Button><Button size="sm" variant="outline" leadingIcon={<Plus className="size-3.5" />} onClick={addSection}>Add section</Button></div>
        </div>

        {sections.map((section, sectionIndex) => {
          const sectionQuestions = questions.filter((question) => (question.sectionId ?? firstSectionId) === section.id);
          return <div key={section.id} className="space-y-2.5">
            <div className="flex items-center gap-2 border-b border-border-subtle pb-2">
              <div className="flex min-w-0 flex-1 items-center gap-2 rounded-lg border border-[#dce7df] bg-[#f3f7f4] px-3 focus-within:border-brand-primary focus-within:ring-2 focus-within:ring-brand-primary/15">
                <span className="shrink-0 text-sm font-semibold uppercase tracking-wider text-text-tertiary">Section {sectionIndex + 1}</span>
                <input
                  aria-label={`Edit section ${sectionIndex + 1} title`}
                  value={section.title}
                  onChange={(event) => save((current) => ({ ...current, collector: { ...current.collector, sections: current.collector.sections.map((item) => item.id === section.id ? { ...item, title: event.target.value } : item) } }))}
                  className="min-w-0 flex-1 bg-transparent py-2 text-sm font-semibold text-brand-primary outline-none"
                />
                <Pencil className="size-3.5 shrink-0 text-brand-primary" aria-hidden="true" />
                <span className="hidden shrink-0 text-sm font-medium text-brand-primary sm:inline">Edit title</span>
              </div>
              <Button size="sm" leadingIcon={<Plus className="size-3.5" />} onClick={() => addQuestion(section.id)}>Add question</Button>
            </div>

            {sectionQuestions.map((question, index) => <div key={question.id} className="rounded-xl border border-border-subtle bg-white p-3">
              <div className="flex items-center gap-2">
                <input
                  aria-label={`Question ${index + 1} in ${section.title}`}
                  value={question.label}
                  onChange={(event) => updateQuestion(question.id, { label: event.target.value })}
                  className="min-w-0 flex-1 rounded-lg border border-border-subtle bg-[#f8faf8] px-3 py-2 text-sm text-text-primary outline-none focus:border-brand-primary focus:ring-2 focus:ring-brand-primary/10"
                />
                <button type="button" aria-label={`Delete ${question.label}`} onClick={() => save((current) => ({ ...current, questions: current.questions.filter((item) => item.id !== question.id) }))} className="flex size-8 shrink-0 items-center justify-center rounded-lg text-text-tertiary hover:bg-error-soft hover:text-error"><Trash2 className="size-3.5" /></button>
              </div>
              <div className="mt-2 flex flex-wrap items-center gap-2">
                <Select ariaLabel={`Answer type for ${question.label}`} value={question.type} onValueChange={(value) => updateQuestion(question.id, { type: value as GuestQuestion["type"] })} options={questionTypes.map((type) => ({ value: type, label: type }))} className="h-8 w-[126px] gap-1.5 rounded-lg px-2.5 text-sm" />
                <label className="inline-flex items-center gap-1.5 text-sm text-text-secondary"><input type="checkbox" checked={question.required} onChange={(event) => updateQuestion(question.id, { required: event.target.checked })} className="size-3.5 accent-brand-primary" />Required</label>
                <div className="ml-auto flex items-center gap-1">
                  <button type="button" disabled={index === 0} aria-label={`Move ${question.label} up`} onClick={() => moveQuestion(question.id, -1)} className="flex size-7 items-center justify-center rounded-lg text-text-secondary hover:bg-[#f1f5f2] disabled:opacity-35"><ArrowUp className="size-3.5" /></button>
                  <button type="button" disabled={index === sectionQuestions.length - 1} aria-label={`Move ${question.label} down`} onClick={() => moveQuestion(question.id, 1)} className="flex size-7 items-center justify-center rounded-lg text-text-secondary hover:bg-[#f1f5f2] disabled:opacity-35"><ArrowDown className="size-3.5" /></button>
                </div>
              </div>
            </div>)}
            {sectionQuestions.length === 0 && <p className="rounded-xl border border-dashed border-border-subtle bg-white px-3 py-4 text-sm text-text-secondary">No questions in this section yet.</p>}
          </div>;
        })}
      </section>

      <aside className="min-w-0 lg:sticky lg:top-5 lg:self-start">
        <p className="mb-2 flex items-center gap-1.5 text-sm font-medium text-text-secondary"><Smartphone className="size-3.5" />Guest phone preview</p>
        <div className="flex max-h-[min(580px,calc(100dvh-5rem))] flex-col overflow-hidden rounded-[1.5rem] border-[4px] border-[#e1e7e5] bg-white shadow-[0_8px_24px_rgba(27,55,40,0.06)]">
          <div className="px-4 py-4" style={{ backgroundColor: `${branding.color}10`, borderTop: `4px solid ${branding.color}` }}>{branding.logo ? <Image unoptimized src={branding.logo} alt="Form logo" width={48} height={48} className="size-12 object-contain" /> : <p className="text-sm font-bold tracking-wider" style={{ color: branding.color }}>NXTEVNT</p>}<h5 className="mt-2 text-base font-semibold leading-snug">{event.name}</h5>{collector.hostLine && <p className="mt-2 text-sm leading-5 text-text-secondary">{collector.hostLine}</p>}</div>
          <div className="min-h-0 space-y-5 overflow-y-auto px-4 py-4">
            {sections.map((section, index) => {
              const sectionQuestions = questions.filter((question) => (question.sectionId ?? firstSectionId) === section.id);
              return <div key={section.id} className="space-y-3"><h6 className="text-sm font-semibold">{index + 1}. {section.title || "Untitled section"}</h6>{sectionQuestions.map((question) => <div key={question.id}><p className="mb-1.5 text-sm font-medium text-text-primary">{question.label || "Untitled question"}{question.required && <span className="text-error"> *</span>}</p>{question.type === "Yes or no" ? <div className="space-y-1 text-sm text-text-secondary"><p>◯ Yes</p><p>◯ No</p></div> : <div className={question.type === "Long answer" ? "h-14 rounded-lg border border-border-subtle bg-[#f8faf8]" : "h-8 rounded-lg border border-border-subtle bg-[#f8faf8]"} />}</div>)}</div>;
            })}
          </div>
        </div>
      </aside>
    </div>
    <EventFormShareDialog event={event} kind="collect" formId={formId} open={shareOpen} onOpenChange={setShareOpen} />
  </div>;
}
