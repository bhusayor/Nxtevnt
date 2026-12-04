"use client";

import { useState } from "react";
import { Check, Copy, Save, ShareNetwork } from "@/components/ui/icons";
import { Button } from "@/components/ui/button";
import { controlReviewSummary, type ControlDayReview } from "@/lib/control-day-review";
import { eventControlRoom } from "@/lib/event-control-room";
import { getEventNotes, type PlannerEvent } from "@/lib/planner-events";
import type { ServiceSave } from "../guest-services/service-option-dialog";
import { ServiceDialog } from "../guest-services/service-ui";

export function ControlDayReviewPanel({ event, review, operator, save, onNewDay }: {
  event: PlannerEvent;
  review: ControlDayReview;
  operator: string;
  save: ServiceSave;
  onNewDay: () => void;
}) {
  const [shareOpen, setShareOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const noteId = `control-review-${review.id}`;
  const saved = getEventNotes(event).some(note => note.id === noteId);
  const zone = event.timeZone || "Africa/Lagos";
  const { metrics, issues, longestOpen } = controlReviewSummary(review, zone);
  const date = new Date(review.endedAt).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: zone });
  const noteTitle = `Control room review · ${date}`;
  const body = [
    ...metrics.map(({ label, value }) => `${label}: ${value}`),
    ...(longestOpen ? [`Longest open: ${longestOpen}`] : []),
    "",
    "Everything that was raised",
    ...(issues.length ? issues.map(issue => `${issue.time} · ${issue.post} · ${issue.priorityLabel} · ${issue.status} · Raised by ${issue.raisedBy}${issue.handledBy ? ` · Handled by ${issue.handledBy}` : ""}${issue.note ? `\n${issue.note}` : ""}`) : ["No concerns were raised."]),
  ].join("\n");
  const shareText = `${event.name}\n${noteTitle}\n\n${body}`;

  function saveReview() {
    save(current => {
      if (eventControlRoom(current).dayReview?.id !== review.id) throw Error("This review changed. Reopen it and try again.");
      const notes = getEventNotes(current);
      if (notes.some(note => note.id === noteId)) return current;
      return { ...current, noteEntries: [{ id: noteId, title: noteTitle, body, author: operator, createdAt: new Date().toISOString(), pinned: false }, ...notes] };
    });
  }

  async function shareReview() {
    if (navigator.share) {
      try {
        await navigator.share({ title: noteTitle, text: shareText });
        return;
      } catch (error) {
        if (error instanceof Error && error.name === "AbortError") return;
      }
    }
    setCopied(false);
    setShareOpen(true);
  }

  async function copyReview() {
    try {
      await navigator.clipboard.writeText(shareText);
      setCopied(true);
    } catch {
      const field = document.getElementById(noteId);
      if (field instanceof HTMLTextAreaElement) {
        field.focus();
        field.select();
      }
    }
  }

  return <section aria-labelledby="control-day-review-title" className="mx-auto max-w-4xl space-y-5 rounded-2xl border border-border-subtle bg-white p-5 sm:space-y-6 sm:p-8">
    <header className="text-center">
      <span className="mx-auto grid size-12 place-items-center rounded-full bg-success-soft text-success"><Check className="size-6" /></span>
      <h3 id="control-day-review-title" tabIndex={-1} className="mt-3 text-2xl font-semibold tracking-tight sm:text-3xl">Day in review</h3>
      <p className="mt-1 text-sm text-text-secondary">Crew link closed · {date}</p>
    </header>
    <dl className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
      {metrics.map(({ label, value }) => <div key={label} className="min-w-0 rounded-xl border border-border-subtle px-3 py-3.5 sm:px-4">
        <dt className="text-[11px] font-medium uppercase tracking-wide text-text-tertiary">{label}</dt>
        <dd className="mt-1 text-lg font-semibold tabular-nums">{value}</dd>
      </div>)}
    </dl>
    {longestOpen && <p className="text-sm text-text-secondary">Longest open <span className="ml-1 font-semibold text-text-primary">{longestOpen}</span></p>}
    <div>
      <h4 className="mb-2.5 text-xs font-semibold uppercase tracking-wide text-text-secondary">Everything that was raised</h4>
      {issues.length ? <ul className="divide-y divide-border-subtle rounded-xl border border-border-subtle">
        {issues.map(issue => <li key={issue.id} className="flex flex-wrap items-start justify-between gap-2 px-3 py-3 text-sm sm:px-4">
          <div className="min-w-0">
            <p className="font-medium"><time dateTime={issue.raisedAt} className="mr-2 font-normal tabular-nums text-text-tertiary">{issue.time}</time>{issue.post}</p>
            <p className="mt-1 break-words text-xs text-text-secondary">{issue.priorityLabel} · Raised by {issue.raisedBy}{issue.handledBy && ` · Handled by ${issue.handledBy}`}</p>
            {issue.note && <p className="mt-1 break-words text-sm text-text-secondary">{issue.note}</p>}
          </div>
          <span className={`rounded-full px-2 py-1 text-xs font-medium ${issue.handledBy ? "bg-success-soft text-success" : "bg-error-soft text-error"}`}>{issue.status}</span>
        </li>)}
      </ul> : <p className="rounded-xl border border-border-subtle bg-background-subtle px-4 py-3 text-sm text-text-secondary">No concerns were raised.</p>}
    </div>
    <div className="grid gap-2 sm:grid-cols-2">
      <Button disabled={saved} leadingIcon={saved ? <Check /> : <Save />} onClick={saveReview}>{saved ? "Saved to event notes" : "Save to the event"}</Button>
      <Button variant="outline" leadingIcon={<ShareNetwork />} onClick={() => void shareReview()}>Share with the team</Button>
    </div>
    <div className="text-center"><Button size="sm" variant="ghost" onClick={onNewDay}>Start a new day</Button></div>
    {shareOpen && <ServiceDialog title="Share with the team" description="Copy this review to share it with your crew." onClose={() => setShareOpen(false)}
      footer={<div className="flex justify-end"><Button leadingIcon={copied ? <Check /> : <Copy />} onClick={() => void copyReview()}>{copied ? "Copied" : "Copy review"}</Button></div>}>
      <textarea id={noteId} aria-label="Day in review to share" readOnly rows={9} value={shareText} className="w-full rounded-xl border border-border-default bg-background-subtle p-3 text-sm" />
    </ServiceDialog>}
  </section>;
}
