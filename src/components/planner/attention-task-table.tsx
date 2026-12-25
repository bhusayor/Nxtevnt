"use client";

import { Check } from "@/components/ui/icons";
import { TaskCommentCount } from "./task-comment-count";
import { Tooltip } from "@/components/ui/tooltip";
import { isTaskActive, isTaskComplete, taskStatus, formatShortEventDate } from "@/lib/planner-events";
import { plannerTeamMemberName, usePlannerTeam } from "@/lib/planner-team";
import { cn } from "@/lib/utils/cn";
import type { AttentionItem } from "./attention-queue-items";
import { AttentionEventCell, attentionCellClass, attentionHeadClass, attentionTableClass } from "./attention-table-cells";

const statuses = { todo: "To do", "in-progress": "In progress", blocked: "Blocked", completed: "Completed", archived: "Archived", canceled: "Cancelled" };

export function AttentionTaskTable({ items, onOpen, onComplete }: { items: AttentionItem[]; onOpen: (item: AttentionItem) => void; onComplete: (item: AttentionItem) => void }) {
  const team = usePlannerTeam();
  return <div className="relative overflow-x-auto"><table className={attentionTableClass} aria-label="Tasks due">
    <colgroup><col className="w-[30%]" /><col className="w-[27%]" /><col className="w-[23%]" /><col className="w-[14%]" /><col className="w-[6%]" /></colgroup>
    <thead className={attentionHeadClass}><tr>{["Task", "Event", "Status", "Progress", ""].map((label, index) => <th key={index} scope="col" className="px-3 py-3 font-medium">{label || <span className="sr-only">Complete task</span>}</th>)}</tr></thead>
    <tbody className="divide-y divide-border-subtle">{items.map(item => {
      const task = item.task;
      if (!task) return null;
      const tasks = item.event?.sections.tasks.filter(isTaskActive) ?? [];
      const done = tasks.filter(isTaskComplete).length;
      const status = taskStatus(task);
      const name = plannerTeamMemberName(team, task.assignee) || "Unassigned";
      return <tr key={item.id} tabIndex={0} aria-label={`Open task: ${task.title}`} onClick={() => onOpen(item)} onKeyDown={event => { if (event.target === event.currentTarget && (event.key === "Enter" || event.key === " ")) { event.preventDefault(); onOpen(item); } }} className="h-[76px] cursor-pointer hover:bg-[#f8fbf9] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand-primary">
        <td className={attentionCellClass}><div className="flex items-start gap-2"><span className="line-clamp-2 font-semibold leading-5">{task.title}</span><TaskCommentCount task={task} eventId={item.eventId} onClick={() => onOpen(item)} /></div><p className="mt-1 truncate text-sm text-text-secondary">{name}</p></td>
        <td className={attentionCellClass}><AttentionEventCell event={item.event} name={item.context} /></td>
        <td className={attentionCellClass}><span className={cn("inline-flex rounded-full px-2 py-0.5 text-xs font-medium", status === "in-progress" ? "bg-[#fff3df] text-[#875e20]" : status === "blocked" ? "bg-[#fff0d4] text-[#805a13]" : "bg-[#eff2f3] text-[#63716f]")}>{statuses[status]}</span><p className={cn("mt-1 text-sm", item.overdue ? "text-error" : "text-text-secondary")}>{task.dueDate ? `${item.overdue ? "Overdue · " : ""}${formatShortEventDate(task.dueDate)}` : "No due date"}</p></td>
        <td className={attentionCellClass}><div role="progressbar" aria-label={`Task progress for ${item.context}`} aria-valuemin={0} aria-valuemax={tasks.length || 1} aria-valuenow={done} className="h-1.5 overflow-hidden rounded-full bg-[#e8ecee]"><span className="block h-full rounded-full bg-[#558bb5]" style={{ width: `${tasks.length ? done / tasks.length * 100 : 0}%` }} /></div><p className="mt-1.5 whitespace-nowrap text-sm tabular-nums text-text-secondary">{done} of {tasks.length}</p></td>
        <td className="py-2.5 pr-3"><Tooltip content="Complete task"><button type="button" aria-label={`Complete task: ${task.title}`} onClick={event => { event.stopPropagation(); onComplete(item); }} className="flex size-9 items-center justify-center rounded-lg border border-[#5ca985] bg-[#f1faf5] text-[#258258] hover:bg-[#dcefe4]"><Check className="size-5" /></button></Tooltip></td>
      </tr>;
    })}</tbody>
  </table></div>;
}
