"use client";

import { useState } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { Check, X } from "@/components/ui/icons";
import { Button } from "@/components/ui/button";
import { completePlannerTask, formatEventDate, isTaskComplete, type EventItem, type PlannerEvent } from "@/lib/planner-events";

export function AttentionTaskDialog({ task, event, onClose, onCompleted }: { task: EventItem; event: PlannerEvent; onClose: () => void; onCompleted: () => void }) {
  const [error, setError] = useState("");
  function complete() {
    try {
      completePlannerTask(event.id, task.id);
      onCompleted(); onClose();
    } catch (problem) { setError(problem instanceof Error ? problem.message : "The task could not be completed."); }
  }
  return <Dialog.Root open onOpenChange={open => { if (!open) onClose(); }}><Dialog.Portal><Dialog.Overlay className="fixed inset-0 z-50 bg-[#10231a]/45 backdrop-blur-[2px]" /><Dialog.Content className="fixed left-1/2 top-1/2 z-50 flex max-h-[88dvh] w-[calc(100vw-2rem)] max-w-xl -translate-x-1/2 -translate-y-1/2 flex-col overflow-hidden rounded-2xl border border-border-subtle bg-white shadow-2xl"><header className="flex items-start justify-between gap-4 border-b border-border-subtle bg-[#f7faf8] px-6 py-5"><div><p className="text-xs text-text-secondary">{event.name}</p><Dialog.Title className="mt-2 text-xl font-semibold">{task.title}</Dialog.Title><Dialog.Description className="mt-1 text-sm text-text-secondary">Review the details and complete this task.</Dialog.Description></div><Dialog.Close asChild><button type="button" aria-label="Close task" className="flex size-9 shrink-0 items-center justify-center rounded-lg hover:bg-white"><X className="size-5" /></button></Dialog.Close></header><div className="min-h-0 space-y-5 overflow-y-auto px-6 py-5"><dl className="grid gap-5 rounded-xl border border-border-subtle bg-[#fafcfb] p-4 sm:grid-cols-2">{[
    ["Assigned to", task.assignee || "Unassigned"], ["Due date", task.dueDate ? formatEventDate(task.dueDate, { day: "numeric", month: "short", year: "numeric" }) : "No due date"], ["Priority", task.priority || "Medium"], ["Milestone", event.taskGroups?.find(group => group.id === task.groupId)?.title || "Other tasks"],
  ].map(([label, value]) => <div key={label}><dt className="text-xs text-text-tertiary">{label}</dt><dd className="mt-1 text-sm font-medium capitalize">{value}</dd></div>)}</dl><section><h3 className="text-sm font-semibold">Details</h3><p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-text-secondary">{task.detail || "No extra details added yet."}</p></section>{Boolean(task.comments?.length) && <section className="space-y-3 border-t border-border-subtle pt-4"><h3 className="text-sm font-semibold">Team updates</h3>{task.comments!.map(comment => <article key={comment.id} className="rounded-xl bg-background-subtle p-3"><p className="text-xs font-semibold">{comment.author}</p><p className="mt-1 whitespace-pre-wrap text-sm text-text-secondary">{comment.body}</p></article>)}</section>}{error && <p role="alert" className="text-sm text-error">{error}</p>}</div><footer className="flex justify-end gap-2 border-t border-border-subtle px-6 py-4"><Button type="button" variant="outline" onClick={onClose}>Cancel</Button><Button type="button" disabled={isTaskComplete(task)} leadingIcon={<Check className="size-4" />} onClick={complete}>{isTaskComplete(task) ? "Completed" : "Complete task"}</Button></footer></Dialog.Content></Dialog.Portal></Dialog.Root>;
}
