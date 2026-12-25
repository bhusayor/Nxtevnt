"use client";

import { useEffect, useId, useRef, useState } from "react";
import Link from "next/link";
import * as Dialog from "@radix-ui/react-dialog";
import { ArrowUpRight, CalendarDays, Check, Eye, MessageSquareText, Pencil, Send, X } from "@/components/ui/icons";
import { Button, buttonVariants } from "@/components/ui/button";
import { Select } from "@/components/ui/select";
import { TaskPriorityBadge } from "./task-priority-badge";
import { TaskMoveDialog } from "./task-move-dialog";
import { TaskDetailEditor, type TaskDetailsChange } from "./task-detail-editor";
import { taskColumns } from "./task-kanban-board";
import { formatEventDate, isTaskComplete, taskStatus, type EventItem, type EventTaskGroup, type TaskStatus } from "@/lib/planner-events";
import { markTaskCommentsRead, orderedTaskComments, taskCommentRole, taskCommentTime, useTaskCommentState } from "@/lib/task-comments";
import { localEventToday } from "@/lib/event-weather";
import { cn } from "@/lib/utils/cn";

export function TaskDetailDialog({ task, groups, eventName, eventId, clientName, assigneeName, focusComments, eventHref, onClose, onEdit, onSave, onMove, onStatus, onComment }: {
  task: EventItem; groups: EventTaskGroup[]; eventName: string; eventId?: string; clientName?: string; assigneeName?: string; focusComments?: boolean; eventHref?: string;
  onClose: () => void; onEdit?: () => void; onSave?: (change: TaskDetailsChange) => boolean;
  onMove: (groupId: string | null) => boolean; onStatus: (status: TaskStatus) => boolean; onComment: (body: string) => boolean;
}) {
  const [body, setBody] = useState("");
  const [moving, setMoving] = useState(false);
  const [editing, setEditing] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const input = useRef<HTMLTextAreaElement>(null);
  const commentInputId = useId();
  const commentsEnd = useRef<HTMLDivElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const { viewer, unread } = useTaskCommentState(eventId, task);
  // Keep the new-comment markers for this visit while clearing the bubbles outside.
  const [newIds, setNewIds] = useState(() => new Set(unread.map(comment => comment.id)));
  if (unread.some(comment => !newIds.has(comment.id))) setNewIds(new Set([...newIds, ...unread.map(comment => comment.id)]));
  const comments = orderedTaskComments(task.comments);
  const groupId = groups.some(group => group.id === task.groupId) ? task.groupId! : "other";
  useEffect(() => {
    if (!eventId) return;
    try { markTaskCommentsRead(eventId, task, viewer); } catch { /* A read receipt never blocks the conversation. */ }
  }, [eventId, task, viewer]);
  useEffect(() => {
    const viewport = window.visualViewport;
    function fitPhoneSheet() {
      if (!panel.current || !viewport) return;
      const phone = window.matchMedia("(max-width: 639px)").matches;
      // The visual viewport excludes the keyboard; keep the composer above it.
      panel.current.style.maxHeight = phone ? `${viewport.height * 0.94}px` : "";
      panel.current.style.bottom = phone ? `${Math.max(0, window.innerHeight - viewport.height - viewport.offsetTop)}px` : "";
    }
    fitPhoneSheet();
    viewport?.addEventListener("resize", fitPhoneSheet);
    viewport?.addEventListener("scroll", fitPhoneSheet);
    window.addEventListener("resize", fitPhoneSheet);
    return () => {
      viewport?.removeEventListener("resize", fitPhoneSheet);
      viewport?.removeEventListener("scroll", fitPhoneSheet);
      window.removeEventListener("resize", fitPhoneSheet);
    };
  }, []);
  function changeStatus(status: TaskStatus) {
    if (!onStatus(status)) { setError("Couldn’t update the status. Please try again."); return; }
    setError(""); setNotice("Status updated.");
  }
  return <><Dialog.Root open onOpenChange={open => { if (!open) onClose(); }}><Dialog.Portal>
    <Dialog.Overlay className="fixed inset-0 z-50 bg-[#10231a]/50 backdrop-blur-[2px]" />
    <Dialog.Content ref={panel} onOpenAutoFocus={event => { if (focusComments) { event.preventDefault(); input.current?.focus(); commentsEnd.current?.scrollIntoView({ block: "nearest" }); } }} className="fixed inset-x-0 bottom-0 z-50 flex max-h-[94dvh] flex-col overflow-hidden rounded-t-2xl bg-white shadow-[var(--shadow-lg)] focus:outline-none sm:bottom-auto sm:left-1/2 sm:top-1/2 sm:w-[min(40rem,calc(100vw-2rem))] sm:max-h-[90dvh] sm:-translate-x-1/2 sm:-translate-y-1/2 sm:rounded-2xl">
      <header className="flex shrink-0 items-start justify-between gap-4 border-b border-border-subtle px-5 py-4 sm:px-6"><div className="min-w-0"><p className="mb-1 truncate text-sm text-text-tertiary">{eventName}</p><Dialog.Title className="break-words text-lg font-semibold leading-7">{task.title}</Dialog.Title><Dialog.Description className="mt-1 text-sm text-text-secondary">Task details and team conversation</Dialog.Description></div><Dialog.Close asChild><button type="button" aria-label="Close task details" className="flex size-9 shrink-0 items-center justify-center rounded-full border border-border-subtle"><X className="size-4" aria-hidden="true" /></button></Dialog.Close></header>
      <div data-task-scroll className="min-h-0 space-y-5 overflow-y-auto overscroll-contain px-5 py-5 sm:px-6">
        <div className="grid gap-4 sm:grid-cols-2"><Select label="Status" value={taskStatus(task)} options={taskColumns.map(entry => ({ label: entry.label, value: entry.value }))} onValueChange={value => changeStatus(value as TaskStatus)} /><div><p className="text-sm font-medium">Milestone</p><button type="button" aria-label={`Move ${task.title} to another milestone`} onClick={() => setMoving(true)} className="mt-1.5 flex min-h-11 w-full items-center justify-between gap-3 rounded-lg border border-border-default bg-white px-3 text-left text-sm hover:border-brand-primary"><span className="truncate">{groups.find(group => group.id === groupId)?.title || "Other tasks"}</span><span className="shrink-0 font-semibold text-brand-primary">Move</span></button></div></div>
        <dl className="grid grid-cols-2 gap-x-4 gap-y-4 rounded-xl border border-border-subtle p-4 text-sm"><div><dt className="text-text-tertiary">Assignee</dt><dd className="mt-1.5 font-medium">{assigneeName || task.assignee || "Unassigned"}</dd></div><div><dt className="text-text-tertiary">Priority</dt><dd className="mt-1.5"><TaskPriorityBadge priority={task.priority} showSuffix /></dd></div><div><dt className="text-text-tertiary">Due date</dt><dd className={cn("mt-1.5 flex items-center gap-1.5", task.dueDate && task.dueDate < localEventToday() && !isTaskComplete(task) && "text-error")}><CalendarDays className="size-4 shrink-0" aria-hidden="true" />{task.dueDate ? formatEventDate(task.dueDate, { day: "numeric", month: "short", year: "numeric" }) : "No due date"}</dd></div><div><dt className="text-text-tertiary">Visibility</dt><dd className="mt-1.5 flex items-center gap-1.5"><Eye className="size-4 shrink-0" aria-hidden="true" />{task.clientVisible ? "Client-visible" : "Team only"}</dd></div></dl>
        {editing && onSave ? <TaskDetailEditor task={task} onSave={onSave} onCancel={() => setEditing(false)} /> : <section><div className="flex items-center justify-between"><h3 className="text-sm font-semibold">Details</h3>{(onSave || onEdit) && <button type="button" onClick={() => onSave ? setEditing(true) : onEdit?.()} className="inline-flex min-h-9 items-center gap-1.5 text-sm font-semibold text-brand-primary hover:underline"><Pencil className="size-4" aria-hidden="true" />Edit task</button>}</div><p className="mt-2 whitespace-pre-wrap break-words text-sm leading-6 text-text-secondary">{task.detail || "No extra details added yet."}</p></section>}
        <section aria-label="Task conversation" className="border-t border-border-subtle pt-5"><h3 className="flex items-center gap-2 text-sm font-semibold"><MessageSquareText className="size-4" aria-hidden="true" />Comments <span className="font-normal text-text-tertiary">{comments.length}</span></h3><div className="mt-4 space-y-4">{comments.length ? comments.map(entry => {
          const isNew = newIds.has(entry.id);
          return <article key={entry.id} data-new-comment={isNew || undefined} className={cn("flex gap-3 border-l-2 pl-3", isNew ? "border-[#c49a35]" : "border-transparent")}><span aria-hidden="true" className={cn("flex size-8 shrink-0 items-center justify-center rounded-full text-sm font-semibold", isNew ? "bg-[#fff3c9] text-[#946b13]" : "bg-[#edf1ef] text-brand-primary")}>{entry.author.split(" ").filter(Boolean).map(part => part[0]).slice(0, 2).join("")}</span><div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-x-2 gap-y-1"><p className="text-sm font-semibold">{entry.author}</p><span className="rounded bg-background-subtle px-1.5 py-0.5 text-xs font-medium text-text-secondary">{taskCommentRole(entry, clientName)}</span><time dateTime={entry.createdAt} className="text-sm text-text-tertiary">{taskCommentTime(entry.createdAt)}</time>{isNew && <span className="sr-only">New comment</span>}</div><p className="mt-1.5 whitespace-pre-wrap break-words text-sm leading-5 text-text-secondary">{entry.body}</p></div></article>;
        }) : <p className="rounded-xl border border-dashed border-border-subtle p-4 text-sm leading-5 text-text-tertiary">No comments yet. Share an update or ask the team a question.</p>}</div><div ref={commentsEnd} /></section>
      </div>
      <footer className="shrink-0 border-t border-border-subtle bg-white px-5 pb-[max(1rem,env(safe-area-inset-bottom))] pt-3 sm:px-6">
        <form aria-label="Add a task comment" onSubmit={event => {
          event.preventDefault(); if (!body.trim()) return;
          if (onComment(body)) { setBody(""); setError(""); setNotice("Comment posted."); input.current?.focus(); requestAnimationFrame(() => commentsEnd.current?.scrollIntoView({ block: "nearest" })); }
          else setError("Couldn’t post your comment. Please try again.");
        }}><label htmlFor={commentInputId} className="text-sm font-medium">Add a comment</label><div className="mt-1.5 flex items-end gap-2"><textarea ref={input} id={commentInputId} value={body} onChange={event => setBody(event.target.value)} maxLength={1000} rows={2} placeholder="Share a helpful update…" className="min-h-16 max-h-28 min-w-0 flex-1 resize-none rounded-xl border border-border-subtle p-3 text-sm outline-none focus:border-brand-primary focus:ring-2 focus:ring-brand-primary/10" /><Button type="submit" size="sm" disabled={!body.trim()} aria-label="Post comment" className="size-10 shrink-0 px-0"><Send className="size-5" aria-hidden="true" /></Button></div></form>
        {error && <p role="alert" className="mt-2 text-sm text-error">{error}</p>}<p role="status" className="sr-only">{notice}</p>
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2"><Button type="button" variant="outline" size="sm" onClick={onClose}>Close</Button><div className="flex flex-wrap justify-end gap-2">{!isTaskComplete(task) && <Button type="button" variant="outline" size="sm" onClick={() => changeStatus("completed")} leadingIcon={<Check className="size-4" aria-hidden="true" />}>Complete task</Button>}{eventHref && <Link href={eventHref} className={buttonVariants({ size: "sm" })}>Open in the event <ArrowUpRight className="ml-1 size-4" aria-hidden="true" /></Link>}</div></div>
      </footer>
    </Dialog.Content>
  </Dialog.Portal></Dialog.Root>{moving && <TaskMoveDialog key={`${task.id}:${task.groupId ?? "other"}`} task={task} groups={groups} onClose={() => setMoving(false)} onMove={destination => { const saved = onMove(destination); if (saved) { setError(""); setNotice("Milestone updated."); } return saved; }} />}</>;
}
