"use client";

import { currentEventDecisions } from "@/lib/event-decisions";

import { useEffect, useState } from "react";
import Image from "next/image";
import { ArrowRight, Ban, CalendarDays, Check, ClipboardCheck, LogOut, MapPin, RotateCcw, Scale, Star, Trash2, UsersRound, Wallet } from "@/components/ui/icons";
import { ActionMenu } from "@/components/ui/action-menu";
import { EventDetailsEditor } from "@/components/planner/event-details-editor";
import { EventClientDetails, EventOverviewFact } from "@/components/planner/event-client-details";
import { EventCoverEditor } from "@/components/planner/event-cover-editor";
import { EventTierChip } from "@/components/planner/event-tier-chip";
import { EventLinkedEvents } from "@/components/planner/event-linked-events";
import { EventUpcomingPayments } from "@/components/planner/event-upcoming-payments";
import { OverviewDueDate, OverviewQueueHeader, overviewQueueMetadata, overviewQueueRow } from "@/components/planner/event-overview-queue";
import { EventPlanningFee } from "@/components/planner/event-planning-fee";
import { EventMoodboardPreview } from "@/components/planner/event-moodboard";
import { EventPhotoViewer } from "@/components/planner/event-photo-viewer";
import { OverviewMetricCard } from "@/components/planner/overview-metric-card";
import { budgetContext, formatBudgetMoney, useBudgetStore } from "@/lib/planner-budget";
import { usePlannerClients } from "@/lib/planner-clients";
import { eventDayOffset, localEventToday } from "@/lib/event-weather";
import { completePlannerTask, formatEventDate, formatEventPlace, isCustomCover, isEventCancelled, isTaskActive, isTaskComplete, taskStatus, type PlannerEvent } from "@/lib/planner-events";
import { plannerTeamMemberName, usePlannerTeam } from "@/lib/planner-team";
import { shouldLeaveEvent } from "@/lib/event-removal";

type Props = {
  event: PlannerEvent;
  onOpenTasks: (taskId?: string) => void;
  onOpenMoodboard: (addPhoto?: boolean) => void;
  onOpenDecisions?: () => void;
  onOpenPeople: () => void;
  actionsId: string;
  onStartTimeChanged?: (minutes: number) => void;
  onCancelEvent: () => void;
  onReopenEvent: () => void;
  onRemoveEvent: () => void;
};

export function EventOverviewPanel({ event, onOpenTasks, onOpenMoodboard, onOpenPeople, actionsId, onStartTimeChanged, onCancelEvent, onReopenEvent, onRemoveEvent }: Props) {
  const [showCover, setShowCover] = useState(false);
  const [taskError, setTaskError] = useState("");
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => {
    const initial = window.setTimeout(() => setNow(new Date()), 0);
    const timer = window.setInterval(() => setNow(new Date()), 60_000);
    return () => { window.clearTimeout(initial); window.clearInterval(timer); };
  }, []);
  const clients = usePlannerClients();
  const team = usePlannerTeam();
  const budgetStore = useBudgetStore();
  const budgetItems = budgetContext([event], budgetStore, event.id, event.currency || "NGN").items;
  const budgeted = budgetItems.reduce((total, item) => total + item.budgeted, 0);
  const clientBudget = Number(event.targetBudget || (!event.budgetTemplateId ? event.budget : "")) || null;
  const client = event.clientId ? clients.find((item) => item.id === event.clientId) : clients.find((item) => item.name.toLocaleLowerCase() === event.clientName.trim().toLocaleLowerCase());
  const tasks = event.sections.tasks.filter(isTaskActive);
  const completed = tasks.filter(isTaskComplete).length;
  const pending = tasks.filter((task) => !isTaskComplete(task));
  const nextTasks = [...pending].sort((first, second) =>
    Number(taskStatus(second) === "blocked") - Number(taskStatus(first) === "blocked") ||
    (first.dueDate || "9999").localeCompare(second.dueDate || "9999") ||
    Number(second.priority === "high") - Number(first.priority === "high"),
  ).slice(0, 3);
  const booked = budgetItems.filter((item) => item.vendorStatus === "booked" && item.status !== "cancelled").length;
  const decisions = currentEventDecisions(event).filter((item) => !item.done).length;
  const today = now ? localEventToday(event.timeZone || "Africa/Lagos", now) : "";
  const daysUntil = eventDayOffset(event.date, today);
  const cancelled = isEventCancelled(event);
  const futureEvent = !cancelled && daysUntil > 0;
  const countdown = cancelled ? "Plans paused" : !Number.isFinite(daysUntil) ? "Date to be confirmed" : daysUntil === 0 ? "It’s event day" : daysUntil < 0 ? "Event day passed" : String(daysUntil);
  const time = event.startTime && [event.startTime, event.endTime].filter(Boolean).join(" – ");
  const currency = event.currency || "NGN";
  const eventPath = `/planner/events/${encodeURIComponent(event.id)}`;
  const leadPlanner = plannerTeamMemberName(team, event.assignedTeamMember);
  const title = event.name.trim();
  const names = title.split(/\s+(?:&|and)\s+/i, 2);
  const initials = (names.length > 1 ? names.map(name => Array.from(name)[0]).join("&") : title.split(/\s+/, 2).map(word => Array.from(word)[0]).join("")).toLocaleUpperCase();

  return (
    <div className="space-y-5">
      <section aria-label="Event details" className="grid overflow-hidden rounded-xl border border-border-subtle bg-white lg:grid-cols-[minmax(0,32fr)_minmax(0,68fr)]">
        <div className="relative h-56 bg-[#edf0e9] sm:h-64 lg:h-auto lg:min-h-80">
          <button type="button" aria-label={`Open full photo for ${event.name}`} onClick={() => setShowCover(true)} className="absolute inset-0 block w-full focus-visible:outline-2 focus-visible:outline-offset-[-3px] focus-visible:outline-brand-primary">
            <Image src={event.image} alt={`Cover photo for ${event.name}`} fill priority unoptimized={isCustomCover(event.image)} sizes="(min-width: 1024px) 35vw, (min-width: 768px) 40vw, 100vw" className="object-cover" />
          </button>
          <div className="pointer-events-none absolute inset-0 bg-linear-to-t from-black/80 via-black/10 to-transparent" />
          <div aria-label="Event countdown" className="pointer-events-none absolute bottom-5 left-5 max-w-[calc(100%-6rem)] text-white">
            {futureEvent ? <><p className="text-xs font-semibold uppercase tracking-wide text-white/90">Until the event</p><p className="mt-1.5 flex flex-wrap items-baseline gap-x-2"><span className="text-4xl font-semibold leading-none tracking-tight tabular-nums sm:text-5xl">{countdown}</span><span className="text-sm font-medium">{daysUntil === 1 ? "day" : "days"} to go</span></p></> : <p className="text-sm font-semibold">{now || cancelled ? countdown : "Event countdown"}</p>}
          </div>
          <EventCoverEditor event={event} />
        </div>
        <div className="@container flex min-w-0 flex-col justify-center gap-4 p-3 sm:gap-5 sm:p-5">
          <header className="flex items-start gap-2 @md:gap-3">
            {initials && <span aria-hidden="true" className="hidden size-10 shrink-0 place-items-center rounded-xl bg-[#fcf6e8] text-xs font-semibold text-[#72562c] @sm:grid">{initials}</span>}
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                <h2 className="max-w-full text-base font-semibold leading-tight tracking-tight [overflow-wrap:anywhere] @md:text-lg">{event.name}</h2>
                <EventTierChip eventId={event.id} eventName={event.name} tier={event.tier} cancelled={cancelled} mode="overview" />
              </div>
              <p className="mt-1 text-xs leading-5 text-text-secondary">{event.type}{leadPlanner && <> · {leadPlanner} is lead planner</>}</p>
            </div>
            <div className="flex shrink-0 items-center gap-1"><EventDetailsEditor event={event} compact onStartTimeChanged={onStartTimeChanged} /><ActionMenu triggerId={actionsId} label={`More actions for ${event.name}`} triggerClassName="size-8" items={[
              { label: "People & access", icon: <UsersRound />, onSelect: onOpenPeople },
              cancelled ? { label: "Reopen event", icon: <RotateCcw />, onSelect: onReopenEvent } : { label: "Cancel event", icon: <Ban />, onSelect: onCancelEvent },
              { label: shouldLeaveEvent(event) ? "Leave event" : "Delete event", icon: shouldLeaveEvent(event) ? <LogOut /> : <Trash2 />, destructive: true, onSelect: onRemoveEvent },
            ]} /></div>
          </header>
          <div className="grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-border-subtle bg-border-subtle @md:grid-cols-3">
            <EventOverviewFact label="Event date" icon={CalendarDays}>
              {event.date ? formatEventDate(event.date, { weekday: "long", day: "numeric", month: "long", year: "numeric" }) : "Date to be confirmed"}
              {time && <span className="block text-xs font-normal text-text-secondary">{time}</span>}
            </EventOverviewFact>
            <EventOverviewFact label="Location" icon={MapPin}>{formatEventPlace(event)}</EventOverviewFact>
            <EventOverviewFact label="Guest size" icon={UsersRound}>{event.guestCount ? `${Number(event.guestCount).toLocaleString("en-NG")} guests` : "Not set yet"}</EventOverviewFact>
            <EventClientDetails client={client} name={event.clientName} />
          </div>
          <EventPlanningFee event={event} />
        </div>
      </section>
      <EventPhotoViewer photo={showCover ? { src: event.image, title: event.name } : null} onClose={() => setShowCover(false)} />

      <section aria-labelledby="planning-at-a-glance">
        <header className="mb-4"><p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.08em] text-[#a4671c]"><Star className="size-4" aria-hidden="true" />The celebration is taking shape</p><h2 id="planning-at-a-glance" className="mt-1 text-xl font-semibold tracking-tight sm:text-2xl">Your planning at a glance</h2></header>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <OverviewMetricCard icon={ClipboardCheck} href={`${eventPath}?section=tasks`} label="Tasks complete" value={`${completed} of ${tasks.length}`} detail={pending.length ? `${pending.length} still to do` : tasks.length ? "Every task is complete" : "Ready for your first task"} tone="sage" progress={tasks.length ? { value: Math.round(completed / tasks.length * 100), label: "Event task completion" } : undefined} className="event-overview-metric" compact />
        <OverviewMetricCard icon={Wallet} href={`${eventPath}?section=budget`} label="Estimated budget" value={formatBudgetMoney(budgeted, currency)} detail={clientBudget !== null ? `Client target · ${formatBudgetMoney(clientBudget, currency)}` : "Your working event estimate"} tone="amber" animateCurrency={currency === "NGN"} className="event-overview-metric" compact />
        <OverviewMetricCard icon={UsersRound} href={`${eventPath}?section=budget&tab=bookings`} label="Vendor bookings" value={booked} detail="Booked budget items" tone="blue" className="event-overview-metric" compact />
        <OverviewMetricCard icon={Scale} href={`${eventPath}?section=decisions`} label="Open decisions" value={decisions} detail={decisions ? "Ready for your next call" : "No decisions waiting"} tone="lilac" className="event-overview-metric" compact />
        </div>
      </section>

      <div data-overview-row="tasks-payments" className="grid auto-rows-fr items-stretch gap-6 lg:grid-cols-2">
        <section aria-labelledby="event-upcoming-tasks" className="flex min-w-0 flex-col overflow-hidden rounded-2xl border border-border-subtle bg-white">
          <OverviewQueueHeader id="event-upcoming-tasks" title="Next 3 tasks" description="Your nearest deadlines and tasks needing attention." action={{ label: "View tasks", onClick: () => onOpenTasks() }} />
          {nextTasks.length ? <ul className="divide-y divide-border-subtle">{nextTasks.map((task) => {
            const milestone = event.taskGroups?.find((group) => group.id === task.groupId);
            const assignee = plannerTeamMemberName(team, task.assignee);
            return <li key={task.id} className={overviewQueueRow}>
              <label className="relative z-10 grid size-8 shrink-0 place-items-center rounded-md hover:bg-background-subtle">
                <input type="checkbox" checked={false} disabled={cancelled} aria-label={`Mark complete: ${task.title}`} onChange={() => { try { completePlannerTask(event.id, task.id); setTaskError(""); } catch (failure) { setTaskError(failure instanceof Error ? failure.message : "Couldn’t complete this task. Please try again."); } }} className="size-4 cursor-pointer accent-brand-primary disabled:cursor-not-allowed" />
              </label>
              <button type="button" aria-label={`Open task: ${task.title}`} onClick={() => onOpenTasks(task.id)} className="group flex min-w-0 flex-1 items-center gap-3 rounded-lg text-left after:absolute after:inset-0 after:content-[''] hover:text-brand-primary focus-visible:outline-2 focus-visible:outline-brand-primary">
                <span className="min-w-0 flex-1"><span className="block break-words text-sm font-semibold leading-5">{task.title}</span>
                  <span className={overviewQueueMetadata}>{milestone?.title || "Event task"}{assignee && ` · ${assignee}`}</span>
                  <OverviewDueDate date={task.dueDate} today={today} blocked={taskStatus(task) === "blocked"} />
                </span>
                <ArrowRight className="size-4 shrink-0 text-text-tertiary group-hover:text-brand-primary" aria-hidden="true" />
              </button>
            </li>;
          })}</ul> : <div className="flex min-h-64 flex-1 flex-col items-center justify-center px-6 py-8 text-center"><span className="flex size-12 items-center justify-center rounded-2xl bg-[#edf5ef] text-brand-primary"><Check className="size-5" aria-hidden="true" /></span><p className="mt-4 text-sm font-semibold">{tasks.length ? "You’re all caught up" : "Start with your first milestone"}</p><p className="mt-2 max-w-xs text-xs leading-6 text-text-secondary">{tasks.length ? "All your current tasks are complete. Add the next steps when you’re ready." : "Group the work into milestones, then add tasks and dates to build your plan."}</p></div>}
          {taskError && <p role="alert" className="border-t border-border-subtle px-5 py-3 text-sm text-error">{taskError}</p>}
        </section>
        <EventUpcomingPayments event={event} today={today} />
      </div>
      <EventMoodboardPreview event={event} onOpen={onOpenMoodboard} />
      <EventLinkedEvents event={event} />
    </div>
  );
}
