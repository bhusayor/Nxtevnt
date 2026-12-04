"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { areaName, assertAreaEdit, getAreaAccess, type EventActor, type EventArea } from "@/lib/event-access";
import { formatEventDate, formatEventPlace, getEventNotes, updatePlannerEvent, type PlannerEvent } from "@/lib/planner-events";
import { formatBudgetMoney, useBudgetStore } from "@/lib/planner-budget";
import { guestWorkspaceData } from "@/lib/event-guests";
import { AreaAccessCard } from "./area-access";

export function AccessPlanningPreview({ event, actor, area }: { event: PlannerEvent; actor: EventActor; area: EventArea }) {
  const [editing, setEditing] = useState(false);
  const [description, setDescription] = useState(event.description);
  const [error, setError] = useState("");
  const budget = useBudgetStore();
  const access = getAreaAccess(event, actor, area);
  if (access === "none") return null;

  const rows = (() => {
    switch (area) {
      case "tasks": return (event.sections.tasks || []).map(item => ({ id: item.id, title: item.title, detail: [item.assignee, item.dueDate && formatEventDate(item.dueDate)].filter(Boolean).join(" · ") }));
      case "notes": return getEventNotes(event).map(item => ({ id: item.id, title: item.title || "Note", detail: item.body }));
      case "moodboard": return (event.moodboardBoards ?? []).map(item => ({ id: item.id, title: item.title, detail: item.description }));
      case "files": return (event.fileEntries ?? []).map(item => ({ id: item.id, title: item.name, detail: "" }));
      case "agenda": return (event.sections.agenda || []).map(item => ({ id: item.id, title: item.title, detail: item.time }));
      case "proposal": return budget.items.filter(item => item.eventId === event.id).map(item => ({ id: item.id, title: item.name, detail: formatBudgetMoney(item.budgeted, event.currency || "NGN") }));
      case "guests": return guestWorkspaceData(event.guestWorkspace).guests.map(item => ({ id: item.id, title: item.name, detail: "" }));
      default: return [];
    }
  })();
  return <div className="space-y-4">
    <h2 className="text-xl font-semibold">{areaName(area)}</h2>
    <AreaAccessCard event={event} area={area} actor={actor} />
    {area === "overview" ? <section className="space-y-3 rounded-2xl border border-border-subtle bg-white p-5">
      <h3 className="font-semibold">{event.name}</h3>
      <p className="text-sm text-text-secondary">{[event.date && formatEventDate(event.date), formatEventPlace(event), event.type].filter(Boolean).join(" · ")}</p>
      <p className="whitespace-pre-wrap text-sm">{event.description}</p>
      {access === "full" && !event.cancelledAt && (editing ? <form className="space-y-3" onSubmit={e => {
        e.preventDefault();
        try {
          updatePlannerEvent(event.id, current => {
            assertAreaEdit(current, actor, "overview");
            if (current.cancelledAt) throw Error("This event is cancelled.");
            return { ...current, description: description.trim() };
          });
          setEditing(false);
        } catch (problem) { setError(problem instanceof Error ? problem.message : "Couldn’t save."); }
      }}><Textarea label="Event description" value={description} onChange={e => setDescription(e.target.value)} maxLength={2000} /><Button type="submit" size="sm">Save description</Button></form>
        : <Button size="sm" variant="outline" onClick={() => setEditing(true)}>Edit description</Button>)}
      {error && <p role="alert" className="text-sm text-error">{error}</p>}
    </section> : rows.length ? <ul className="divide-y divide-border-subtle rounded-2xl border border-border-subtle bg-white">
      {rows.map(item => <li key={item.id} className="px-5 py-3"><p className="text-sm font-semibold">{item.title}</p>{item.detail && <p className="mt-1 whitespace-pre-wrap text-sm text-text-secondary">{item.detail}</p>}</li>)}
    </ul> : <p className="rounded-xl border border-border-subtle bg-white p-5 text-sm text-text-secondary">There’s nothing here yet.</p>}
  </div>;
}
