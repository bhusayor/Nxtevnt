"use client";

import { useRef, useState } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { Check, Clock3, X } from "@/components/ui/icons";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { MoodboardImage } from "./moodboard-image";
import { updatePlannerEvent, useBrowserReady, usePlannerEvents } from "@/lib/planner-events";
import { decisionCategoryLabel, currentEventDecisions, decisionAttachment, decisionFacts, eventDecisionState, requestEventDecisionChange, respondToEventDecision } from "@/lib/event-decisions";

export function ClientDesignDecisions() {
  const events = usePlannerEvents(), ready = useBrowserReady();
  const [selected, setSelected] = useState<{ eventId: string; decisionId: string; revision?: string } | null>(null);
  const [error, setError] = useState(""), [notice, setNotice] = useState(""), [changing, setChanging] = useState(false), [title, setTitle] = useState(""), [reason, setReason] = useState("");
  const changeId = useRef<string | null>(null);
  const requests = events.filter(event => !event.cancelledAt).flatMap(event => currentEventDecisions(event).map(decision => ({ event, decision, image: decisionAttachment(event, decision) }))).sort((a, b) => (b.decision.designApproval?.at || b.decision.decisionRecord?.recordedAt || "").localeCompare(a.decision.designApproval?.at || a.decision.decisionRecord?.recordedAt || ""));
  const current = requests.find(({ event, decision }) => event.id === selected?.eventId && decision.id === selected.decisionId);
  function confirm() {
    if (!current || !selected) return;
    try {
      let found = false;
      updatePlannerEvent(current.event.id, event => { found = true; return respondToEventDecision(event, current.decision.id, selected.revision, "confirm", event.clientName || "Client", new Date().toISOString()); });
      if (!found) throw Error("This event is no longer available.");
      setSelected(null); setNotice("Decision confirmed. Your planner can see your response.");
    } catch (problem) { setError(problem instanceof Error ? problem.message : "Your confirmation could not be saved."); }
  }
  function requestChange() {
    if (!current || !selected) return;
    try {
      let found = false; changeId.current ??= crypto.randomUUID();
      updatePlannerEvent(current.event.id, event => { found = true; return requestEventDecisionChange(event, current.decision.id, { id: changeId.current!, title, note: reason, expectedRevision: selected.revision }, event.clientName || "Client", new Date().toISOString()); });
      if (!found) throw Error("This event is no longer available.");
      setSelected(null); setNotice("Change requested. Your planner will review it. The previous decision remains in the history.");
    } catch (problem) { setError(problem instanceof Error ? problem.message : "Your request could not be saved."); }
  }
  if (!ready || !requests.length) return null;
  return <section className="mx-auto mb-8 max-w-6xl space-y-4">
    <header><p className="text-xs font-semibold uppercase tracking-wider text-brand-primary">Client preview · Decisions</p><h2 className="mt-1 text-xl font-semibold">The choices shaping your event</h2><p className="mt-2 text-sm text-text-secondary">Review decisions, confirm requests or ask your planner for a change.</p></header>
    {notice && <p role="status" className="rounded-xl bg-[#edf5e9] p-4 text-sm text-brand-primary">{notice}</p>}
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">{requests.map(({ event, decision, image }) => {
      const status = eventDecisionState(decision), facts = decisionFacts(event, decision);
      return <button key={event.id + ":" + decision.id} type="button" onClick={() => { setError(""); setChanging(false); changeId.current = null; setSelected({ eventId: event.id, decisionId: decision.id, revision: decision.designApproval?.revision }); }} className="overflow-hidden rounded-2xl border border-border-subtle bg-white text-left hover:border-brand-primary/40">
        {image && <span className="relative block aspect-[2/1]"><MoodboardImage source={image} alt={decision.title} sizes="400px" /></span>}
        <span className="block p-5"><span className="block text-xs text-text-tertiary">{event.name} · {decisionCategoryLabel(decision.decisionCategory)}</span><span className="mt-2 block text-base font-semibold">{decision.title}</span><span className="mt-2 block text-xs text-text-secondary">{facts.who} · {facts.how}</span><span className="mt-4 flex items-center gap-1.5 text-xs font-semibold text-brand-primary">{status === "confirmed" ? <Check className="size-3.5" /> : <Clock3 className="size-3.5" />}{status === "pending-client" ? "Review & confirm" : status === "pending-planner" ? "Waiting on your planner" : "Confirmed · View decision"}</span></span>
      </button>;
    })}</div>
    {selected && <Dialog.Root open onOpenChange={open => { if (!open) setSelected(null); }}><Dialog.Portal><Dialog.Overlay className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm" /><Dialog.Content className="fixed left-1/2 top-1/2 z-50 max-h-[90dvh] w-[calc(100vw-2rem)] max-w-lg -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-2xl bg-white p-5 shadow-xl">
      <header className="flex items-start justify-between gap-3"><div><Dialog.Title className="text-lg font-semibold">{changing ? "Request a change" : current?.decision.title || "Request unavailable"}</Dialog.Title><Dialog.Description className="mt-2 text-sm text-text-secondary">{current?.event.name || "This decision has changed. Close this window to see the latest version."}</Dialog.Description></div><Dialog.Close asChild><button aria-label="Close design decision" className="flex size-8 shrink-0 items-center justify-center rounded-full hover:bg-background-subtle"><X className="size-4" /></button></Dialog.Close></header>
      {current && <div className="mt-5 space-y-4">
        {current.image && !changing && <MoodboardImage source={current.image} alt={current.decision.title} natural sizes="512px" />}
        {changing ? <form onSubmit={form => { form.preventDefault(); requestChange(); }} className="space-y-4">
          <div className="rounded-xl bg-background-subtle p-4"><p className="mb-2 text-xs text-text-tertiary">Previous wording</p><del className="text-sm text-text-secondary">{current.decision.title}</del></div>
          <Input label="What would you like instead?" required maxLength={240} value={title} onChange={e => setTitle(e.target.value)} />
          <Textarea label="Why are you asking for this change?" optional maxLength={280} value={reason} onChange={e => setReason(e.target.value)} />
          <p className="text-xs leading-5 text-text-secondary">Your planner will review this request. Both versions stay in the decision history.</p>
          <div className="flex gap-2"><Button variant="outline" type="button" onClick={() => setChanging(false)}>Back</Button><Button type="submit">Request change</Button></div>
        </form> : <>
          {current.decision.supersedesDecisionId && <div className="rounded-xl bg-background-subtle p-4"><p className="mb-2 text-xs text-text-tertiary">Previous decision</p><del className="text-sm text-text-tertiary">{current.event.sections.decisions.find(item => item.id === current.decision.supersedesDecisionId)?.title}</del></div>}
          {current.decision.decisionRecord?.note && <p className="text-sm leading-6 text-text-secondary">{current.decision.decisionRecord.note}</p>}
          {eventDecisionState(current.decision) === "pending-planner" ? <p role="status" className="rounded-xl bg-[#fff8e8] p-4 text-sm text-[#85672e]">Waiting for your planner to review and accept.</p> : <div className="flex flex-wrap gap-2">
            {eventDecisionState(current.decision) === "pending-client" ? <Button onClick={confirm}>Confirm this decision</Button> : <p className="w-full text-sm font-medium text-brand-primary">Confirmed. Your planner has this decision.</p>}
            <Button variant="outline" onClick={() => { setChanging(true); setTitle(current.decision.title); setReason(""); setError(""); }}>Request a change</Button>
          </div>}
        </>}
        {error && <p role="alert" className="text-sm text-error">{error}</p>}
        <p className="text-xs leading-5 text-text-tertiary">Local preview only. This is not an authenticated client account.</p>
      </div>}
    </Dialog.Content></Dialog.Portal></Dialog.Root>}
  </section>;
}
