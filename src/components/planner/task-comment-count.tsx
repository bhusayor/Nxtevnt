"use client";

import { MessageSquareText } from "@/components/ui/icons";
import { Tooltip } from "@/components/ui/tooltip";
import { useTaskCommentState } from "@/lib/task-comments";
import type { EventItem } from "@/lib/planner-events";
import { cn } from "@/lib/utils/cn";

export function TaskCommentCount({ task, eventId, onClick }: { task: EventItem; eventId?: string; onClick: () => void }) {
  const { unread } = useTaskCommentState(eventId, task);
  const count = task.comments?.length || 0;
  if (!count) return null;
  const description = `${count} ${count === 1 ? "comment" : "comments"}${unread.length ? `, ${unread.length} new` : ""}`;
  return <Tooltip content={description}><button type="button" aria-label={`${description} on ${task.title}`} data-unread-comments={unread.length || undefined} onClick={event => { event.stopPropagation(); onClick(); }} className={cn("pointer-events-auto relative inline-flex min-h-9 min-w-9 shrink-0 items-center justify-center gap-1 rounded-lg px-1.5 text-sm focus-visible:outline-2 focus-visible:outline-brand-primary", unread.length ? "bg-[#fff7de] text-[#976e0e] hover:bg-[#ffefbe]" : "text-text-tertiary hover:bg-background-subtle hover:text-brand-primary")}>
    <MessageSquareText className="size-4" aria-hidden="true" /><span>{count}</span>{Boolean(unread.length) && <span aria-hidden="true" className="absolute right-0.5 top-1 size-1.5 rounded-full bg-[#bd8d19] ring-2 ring-white" />}
  </button></Tooltip>;
}
