"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  CalendarDays, ClipboardCheck, Search, X,
} from "@/components/ui/icons";
import { SearchInput } from "@/components/ui/search-input";
import { Select } from "@/components/ui/select";
import { buttonVariants } from "@/components/ui/button";
import {
  formatEventDate, isCustomCover, isEventCancelled, isTaskComplete, taskStatus,
  useBrowserReady, usePlannerEvents,
  type EventItem, type EventTaskGroup, type PlannerEvent,
} from "@/lib/planner-events";
import { localEventToday } from "@/lib/event-weather";
import { taskSummary } from "@/lib/task-summary";
import { plannerTeamMemberName,usePlannerTeam } from "@/lib/planner-team";
import { completeWorkspaceTask,matchesTaskWheel,taskCompletionUndo,workspaceMilestones,workspaceTasks,type TaskWheelFilter,type WorkspaceTask } from "@/lib/workspace-tasks";
import { WorkspaceProgressWheel } from "./workspace-progress-wheel";
import { WorkspaceTaskTable } from "./workspace-task-table";
import { AttentionTaskDialog } from "./attention-task-dialog";
import { cn } from "@/lib/utils/cn";

type EventProgress = "empty" | "todo" | "in-progress" | "overdue" | "blocked" | "completed";
type ProgressFilter = EventProgress | "all";
type EventTaskSummary = {
  event: PlannerEvent;
  total: number;
  completed: number;
  overdue: number;
  blocked: number;
  nextTask?: EventItem;
  nextGroup?: EventTaskGroup;
  progress: number;
  state: EventProgress;
};

const progressDetails: Record<EventProgress, { label: string; tone: string }> = {
  empty: { label: "No tasks yet", tone: "border-[#e2e8e5] bg-[#f3f6f4] text-[#60716a]" },
  todo: { label: "To do", tone: "border-[#e2e8e5] bg-[#f3f6f4] text-[#60716a]" },
  "in-progress": { label: "In progress", tone: "border-[#d7e6f4] bg-[#edf5fc] text-[#4d7499]" },
  overdue: { label: "Overdue", tone: "border-[#f0d9ce] bg-[#fff3ed] text-[#a5583b]" },
  blocked: { label: "Blocked", tone: "border-[#f2dfcb] bg-[#fff3e6] text-[#9b662f]" },
  completed: { label: "Completed", tone: "border-[#d8ebdf] bg-[#edf7ef] text-[#417d54]" },
};

const progressOptions: { label: string; value: ProgressFilter }[] = [
  { label: "All progress", value: "all" },
  { label: "To do", value: "todo" },
  { label: "In progress", value: "in-progress" },
  { label: "Overdue", value: "overdue" },
  { label: "Blocked", value: "blocked" },
  { label: "Completed", value: "completed" },
  { label: "No tasks yet", value: "empty" },
];

function buildSummary(event: PlannerEvent, today: string): EventTaskSummary {
  const tasks = event.sections.tasks.filter((task) => task.status !== "canceled" && task.status !== "archived");
  const pending = tasks.filter((task) => !isTaskComplete(task));
  const completed = tasks.length - pending.length;
  const overdue = pending.filter((task) => task.dueDate && task.dueDate < today).length;
  const blocked = pending.filter((task) => taskStatus(task) === "blocked").length;
  const nextTask = [...pending].sort((first, second) => {
    const firstDue = first.dueDate || "9999-12-31";
    const secondDue = second.dueDate || "9999-12-31";
    return firstDue.localeCompare(secondDue)
      || Number(taskStatus(second) === "blocked") - Number(taskStatus(first) === "blocked")
      || first.title.localeCompare(second.title);
  })[0];
  const nextGroup = event.taskGroups?.find((group) => group.id === nextTask?.groupId);
  const state: EventProgress = tasks.length === 0 ? "empty"
    : pending.length === 0 ? "completed"
      : overdue > 0 ? "overdue"
        : blocked > 0 ? "blocked"
          : completed > 0 || pending.some((task) => taskStatus(task) === "in-progress") ? "in-progress" : "todo";

  return {
    event, total: tasks.length, completed, overdue, blocked, nextTask, nextGroup,
    progress: tasks.length ? Math.round(completed / tasks.length * 100) : 0, state,
  };
}

function OverviewPanel({events,today,filter,onSelect}:{events:readonly PlannerEvent[];today:string;filter:TaskWheelFilter|null;onSelect:(filter:TaskWheelFilter)=>void}) {
 const milestones=workspaceMilestones(events,today),tasks=taskSummary(events.flatMap(event=>event.sections.tasks),today);
 return <section aria-label="Task overview" className="grid gap-3 lg:grid-cols-2"><WorkspaceProgressWheel title="Milestones" total={milestones.length} overdue={milestones.filter(row=>row.overdue).length} selected={filter?.source==="milestones"?filter.value:undefined} onSelect={value=>onSelect({source:"milestones",value:value as TaskWheelFilter["value"]})} counts={[
 {id:"todo",label:"Not started",value:milestones.filter(row=>row.status==="todo").length,color:"#a78bfa"},
 {id:"in-progress",label:"In progress",value:milestones.filter(row=>row.status==="in-progress").length,color:"#609fff"},
 {id:"completed",label:"Completed",value:milestones.filter(row=>row.status==="completed").length,color:"#2dca95"},
 ]}/><WorkspaceProgressWheel title="Tasks" total={tasks.total} overdue={tasks.overdue} selected={filter?.source==="tasks"?filter.value:undefined} onSelect={value=>onSelect({source:"tasks",value:value as TaskWheelFilter["value"]})} counts={[
 {id:"todo",label:"To do",value:tasks.counts.todo,color:"#a78bfa"},
 {id:"in-progress",label:"In progress",value:tasks.counts["in-progress"],color:"#609fff"},
 {id:"blocked",label:"Blocked",value:tasks.counts.blocked,color:"#efbd31"},
 {id:"completed",label:"Completed",value:tasks.counts.completed,color:"#2dca95"},
 ]}/></section>;
}

function ProgressBadge({ state }: { state: EventProgress }) {
  const { label, tone } = progressDetails[state];
  return <span className={cn("inline-flex w-fit items-center rounded-full border px-2.5 py-1 text-sm font-semibold leading-4", tone)}>{label}</span>;
}

function EventIdentity({ event }: { event: PlannerEvent }) {
  return <div className="flex min-w-0 items-center gap-2.5"><span className="relative size-10 shrink-0 overflow-hidden rounded-lg bg-[#e9efea]"><Image src={event.image} alt="" fill unoptimized={isCustomCover(event.image)} sizes="40px" className="object-cover" /></span><span className="min-w-0"><span className="block truncate text-sm font-semibold text-text-primary" title={event.name}>{event.name}</span><span className="mt-0.5 block whitespace-nowrap text-sm text-text-tertiary">{formatEventDate(event.date, { day: "numeric", month: "short", year: "numeric" })}</span></span></div>;
}

function EventProgressBar({ summary }: { summary: EventTaskSummary }) {
  return <div className="min-w-[130px]"><p className="mb-2 text-sm text-text-tertiary">{summary.completed} of {summary.total} tasks</p><div role="progressbar" aria-label={`${summary.event.name} task completion`} aria-valuemin={0} aria-valuemax={summary.total || 1} aria-valuenow={summary.completed} aria-valuetext={`${summary.completed} of ${summary.total} tasks`} className="h-1.5 overflow-hidden rounded-full bg-[#e8eee9]"><div className="h-full rounded-full bg-[#48976a] transition-[width] duration-500" style={{ width: `${summary.progress}%` }} /></div></div>;
}

function NextTask({ summary }: { summary: EventTaskSummary }) {
  const task = summary.nextTask;
  if (!task) return <div><p className="text-sm font-semibold text-text-primary">{summary.total ? "All tasks completed" : "No tasks added yet"}</p><p className="mt-1 text-sm text-text-tertiary">{summary.total ? "Nothing left on the task list" : "Add a task inside this event"}</p></div>;
  const isOverdue = Boolean(task.dueDate && task.dueDate < localEventToday());
  return <div className="min-w-0"><p className="truncate text-sm font-semibold text-text-primary" title={task.title}>{task.title}</p><p className={cn("mt-1 flex items-center gap-1 text-sm", isOverdue ? "font-semibold text-[#a5583b]" : "text-text-tertiary")}>{task.dueDate ? <><CalendarDays className="size-3.5 shrink-0" aria-hidden="true" />{isOverdue ? "Overdue · " : "Due "}{formatEventDate(task.dueDate, { day: "numeric", month: "short", year:"numeric" })}</> : "No due date set"}</p></div>;
}

function EventRow({ summary, compact = false }: { summary: EventTaskSummary; compact?: boolean }) {
  const href = `/planner/events/${summary.event.id}?section=tasks`;
  if (compact) return <article className="space-y-4 rounded-xl border border-border-subtle bg-white p-4"><div className="flex items-start justify-between gap-3"><EventIdentity event={summary.event} /><ProgressBadge state={summary.state} /></div><div className="grid grid-cols-2 gap-3 border-t border-border-subtle pt-3"><div><p className="mb-1 text-sm font-semibold uppercase tracking-wide text-text-tertiary">Next task</p><NextTask summary={summary} /></div><div><p className="mb-1 text-sm font-semibold uppercase tracking-wide text-text-tertiary">Milestone</p><p className="text-sm text-text-secondary">{summary.nextGroup?.title ?? (summary.nextTask ? "Other tasks" : "—")}</p></div></div><EventProgressBar summary={summary} /><Link href={href} className={buttonVariants({variant:"outline",size:"sm"})}>View tasks</Link></article>;

  return <tr className="border-t border-border-subtle transition-colors hover:bg-[#fbfcfb]"><td className="max-w-52 px-5 py-4"><EventIdentity event={summary.event} /></td><td className="max-w-56 px-4 py-4"><NextTask summary={summary} /></td><td className="max-w-44 px-4 py-4 text-sm text-text-secondary"><span className="block truncate" title={summary.nextGroup?.title ?? ""}>{summary.nextGroup?.title ?? (summary.nextTask ? "Other tasks" : "—")}</span></td><td className="min-w-40 px-4 py-4"><EventProgressBar summary={summary} /></td><td className="px-4 py-4"><ProgressBadge state={summary.state} /></td><td className="px-4 py-4 text-right"><Link href={href} className={cn(buttonVariants({variant:"outline",size:"sm"}),"whitespace-nowrap")}>View tasks</Link></td></tr>;
}

export function PlannerTasksPage() {
  const ready=useBrowserReady(),events=usePlannerEvents(),team=usePlannerTeam();
  const [view,setView]=useState<"events"|"tasks">("events");
  const [query,setQuery]=useState(""),[eventFilter,setEventFilter]=useState("all"),[personFilter,setPersonFilter]=useState("all");
  const [progressFilter,setProgressFilter]=useState<ProgressFilter>("all"),[statusFilter,setStatusFilter]=useState<ProgressFilter>("all");
  const [wheelFilter,setWheelFilter]=useState<TaskWheelFilter|null>(null);
  const [selected,setSelected]=useState<{eventId:string;taskId:string}|null>(null);
  const [notice,setNotice]=useState<{text:string;undo:()=>void}|null>(null),[error,setError]=useState("");
  const today=localEventToday();
  const activeEvents=events.filter(event=>event.stage!=="prospect"&&!isEventCancelled(event));
  const summaries=activeEvents.map(event=>buildSummary(event,today)),rows=workspaceTasks(activeEvents,today);
  const personName=(assignment?:string)=>plannerTeamMemberName(team,assignment)||"Unassigned";
  const people=[...new Set(rows.map(row=>personName(row.task.assignee)))].sort();
  const search=query.trim().toLowerCase();
  const filtered=summaries.filter(summary=>(eventFilter==="all"||summary.event.id===eventFilter)&&(progressFilter==="all"||summary.state===progressFilter)&&(!search||`${summary.event.name} ${summary.event.clientName??""}`.toLowerCase().includes(search))).sort((a,b)=>{
   const urgency:Record<EventProgress,number>={overdue:0,blocked:1,"in-progress":2,todo:3,empty:4,completed:5};
   return urgency[a.state]-urgency[b.state]||(a.nextTask?.dueDate||"9999").localeCompare(b.nextTask?.dueDate||"9999")||a.event.date.localeCompare(b.event.date);
  });
  const filteredTasks=rows.filter(row=>(eventFilter==="all"||row.event.id===eventFilter)&&(personFilter==="all"||personName(row.task.assignee)===personFilter)&&matchesTaskWheel(row,wheelFilter,today)&&(statusFilter==="all"||(statusFilter==="overdue"?!isTaskComplete(row.task)&&Boolean(row.task.dueDate&&row.task.dueDate<today):taskStatus(row.task)===statusFilter))&&(!search||`${row.task.title} ${row.event.name} ${row.milestone?.group.title||""} ${personName(row.task.assignee)}`.toLowerCase().includes(search))).sort((a,b)=>Number(isTaskComplete(a.task))-Number(isTaskComplete(b.task))||(a.task.dueDate||"9999").localeCompare(b.task.dueDate||"9999")||a.task.title.localeCompare(b.task.title));
  const labels:Record<string,string>={todo:wheelFilter?.source==="milestones"?"Not started":"To do","in-progress":"In progress",blocked:"Blocked",completed:"Completed",overdue:"Overdue"};
  const filterWords=[wheelFilter?`${wheelFilter.source==="milestones"?"Milestones":"Tasks"}: ${labels[wheelFilter.value]}`:"",query?`Search: ${query}`:"",eventFilter!=="all"?activeEvents.find(event=>event.id===eventFilter)?.name:"",view==="tasks"&&personFilter!=="all"?personFilter:"",view==="tasks"&&statusFilter!=="all"?labels[statusFilter]:"",view==="events"&&progressFilter!=="all"?progressDetails[progressFilter].label:""].filter(Boolean).join(" · ");
  function clearFilters(){setQuery("");setEventFilter("all");setPersonFilter("all");setProgressFilter("all");setStatusFilter("all");setWheelFilter(null);}
  function pickWheel(filter:TaskWheelFilter){clearFilters();setWheelFilter(filter);setView("tasks");requestAnimationFrame(()=>document.getElementById("workspace-task-list")?.scrollIntoView({block:"start",behavior:window.matchMedia("(prefers-reduced-motion: reduce)").matches?"auto":"smooth"}));}
  function open(row:WorkspaceTask){setSelected({eventId:row.event.id,taskId:row.task.id});setError("");}
  function complete(row:WorkspaceTask){try{const undo=completeWorkspaceTask(row.event.id,row.task.id);setNotice({text:`${row.task.title} completed.`,undo});setError("");}catch(problem){setError(problem instanceof Error?problem.message:"Could not complete this task.");}}
  const selectedEvent=events.find(event=>event.id===selected?.eventId),selectedTask=selectedEvent?.sections.tasks.find(task=>task.id===selected?.taskId);
  return <div className="w-full min-w-0 space-y-6 pb-10">
    <header><p className="text-sm font-semibold uppercase tracking-[0.12em] text-brand-primary">Across your workspace</p><h1 className="mt-1 text-[1.75rem] font-semibold tracking-[-0.04em] text-text-primary sm:text-[2rem]">Tasks</h1><p className="mt-1 text-sm text-text-secondary">Every task across your events, in one place.</p></header>
    {!ready?<div className="h-80 animate-pulse rounded-2xl bg-white" aria-label="Loading tasks"/>:<>
      <OverviewPanel events={activeEvents} today={today} filter={wheelFilter} onSelect={pickWheel}/>
      {notice&&<div role="status" className="flex items-center justify-between gap-3 rounded-xl border border-[#d1e5d7] bg-[#f0f8f2] px-4 py-2 text-sm"><span>{notice.text}</span><button type="button" className="min-h-9 font-semibold text-brand-primary underline underline-offset-2" onClick={()=>{try{notice.undo();setNotice(null);setError("");}catch(problem){setError(problem instanceof Error?problem.message:"Could not undo this change.");}}}>Undo</button></div>}
      {error&&<p role="alert" className="rounded-lg bg-error-soft p-3 text-sm text-error">{error}</p>}
      {!activeEvents.length?<section className="rounded-2xl border border-border-subtle bg-white px-6 py-12 text-center"><ClipboardCheck className="mx-auto size-10 text-brand-primary" aria-hidden="true"/><h2 className="mt-4 text-xl font-semibold">{events.length?"No active events to track":"Your plan starts with an event"}</h2><p className="mt-2 text-sm text-text-secondary">Create an event and add its tasks and milestones to get started.</p><Link href={events.length?"/planner/events":"/planner/create-event"} className={cn(buttonVariants(),"mt-5")}>{events.length?"View events":"Create an event"}</Link></section>:<section id="workspace-task-list" aria-label="Workspace task list" className="scroll-mt-6 overflow-hidden rounded-2xl border border-border-subtle bg-white">
        <div className="flex flex-wrap items-center gap-3 border-b border-border-subtle p-4"><div role="group" aria-label="Task list view" className="inline-flex shrink-0 rounded-xl bg-[#f1f3f3] p-1">{[{id:"events",label:"By event"},{id:"tasks",label:"All tasks"}].map(tab=><button key={tab.id} type="button" aria-pressed={view===tab.id} onClick={()=>{setView(tab.id as typeof view);if(tab.id==="events"){setWheelFilter(null);setPersonFilter("all");setStatusFilter("all");}}} className={cn("min-h-9 rounded-lg px-3 text-sm font-medium",view===tab.id?"bg-white text-brand-primary shadow-sm":"text-text-secondary")}>{tab.label}</button>)}</div>
        <div className="min-w-44 flex-1"><SearchInput aria-label={view==="tasks"?"Search all tasks":"Search events"} placeholder={view==="tasks"?"Search tasks, events or people":"Search events or clients"} value={query} onChange={input=>setQuery(input.target.value)} onClear={()=>setQuery("")}/></div><div className="w-44"><Select ariaLabel="Filter tasks by event" value={eventFilter} onValueChange={setEventFilter} options={[{label:"All events",value:"all"},...activeEvents.map(event=>({label:event.name,value:event.id}))]}/></div>
        {view==="tasks"?<><div className="w-40"><Select ariaLabel="Filter tasks by person" value={personFilter} onValueChange={setPersonFilter} options={[{label:"All people",value:"all"},...people.map(name=>({label:name,value:name}))]}/></div><div className="w-40"><Select ariaLabel="Filter all tasks by status" value={wheelFilter?.source==="tasks"?wheelFilter.value:statusFilter} onValueChange={value=>{setStatusFilter(value as ProgressFilter);setWheelFilter(null);}} options={progressOptions.filter(option=>option.value!=="empty").map(option=>({...option,label:option.value==="all"?"All statuses":option.label}))}/></div></>:<div className="w-44"><Select ariaLabel="Filter events by task progress" value={progressFilter} onValueChange={value=>setProgressFilter(value as ProgressFilter)} options={progressOptions}/></div>}</div>
        <div className="flex min-h-12 items-center justify-between gap-3 border-b border-border-subtle px-4 py-2 text-sm text-text-secondary"><span>{filterWords?`Showing ${filterWords} · `:""}{view==="tasks"?`${filteredTasks.length} tasks`:`${filtered.length} events`}</span>{filterWords&&<button type="button" aria-label="Clear task filters" title="Clear filters" onClick={clearFilters} className="grid size-9 shrink-0 place-items-center rounded-lg hover:bg-background-subtle"><X className="size-4" aria-hidden="true"/></button>}</div>
        {view==="tasks"?(filteredTasks.length?<WorkspaceTaskTable rows={filteredTasks} today={today} personName={personName} onOpen={open} onComplete={complete}/>:<TaskListEmpty onClear={clearFilters}/>):filtered.length?<><div className="hidden overflow-x-auto md:block"><table className="planner-data-table w-full min-w-[960px] border-collapse text-left" aria-label="Tasks by event"><thead className="bg-[#f8faf8] text-xs font-medium uppercase tracking-wide text-text-tertiary"><tr>{["Event","Next task","Current milestone","Task progress","Status",""] .map((label,index)=><th key={index} className="whitespace-nowrap px-4 py-3">{label||<span className="sr-only">Open event tasks</span>}</th>)}</tr></thead><tbody>{filtered.map(summary=><EventRow key={summary.event.id} summary={summary}/>)}</tbody></table></div><div className="grid gap-3 bg-[#fbfcfb] p-3 md:hidden">{filtered.map(summary=><EventRow key={summary.event.id} summary={summary} compact/>)}</div></>:<TaskListEmpty onClear={clearFilters}/>}</section>}
      {selectedEvent&&selectedTask&&<AttentionTaskDialog task={selectedTask} event={selectedEvent} onClose={()=>setSelected(null)} onCompleted={()=>{try{setNotice({text:`${selectedTask.title} completed.`,undo:taskCompletionUndo(selectedEvent.id,selectedTask)});setError("");}catch(problem){setError(problem instanceof Error?problem.message:"Could not prepare Undo.");}}}/>}
    </>}
  </div>;
}
function TaskListEmpty({onClear}:{onClear:()=>void}){return <div className="px-6 py-12 text-center"><Search className="mx-auto size-6 text-brand-primary" aria-hidden="true"/><h3 className="mt-3 text-base font-semibold">Nothing matches these filters</h3><p className="mt-2 text-sm text-text-secondary">Try another selection or show all work.</p><button type="button" onClick={onClear} className="mt-3 min-h-9 text-sm font-semibold text-brand-primary underline underline-offset-2">Clear filters</button></div>;}
