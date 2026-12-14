"use client";

import { useEffect, useState } from "react";
import { BriefcaseBusiness, CalendarClock, CircleDollarSign, ClipboardCheck, Clock3, Copy, ImageIcon, Info, List, Pencil, Pin, Plus, ReceiptText, SlidersHorizontal, UserRound, UsersRound, type PhosphorIcon } from "@/components/ui/icons";
import { Button } from "@/components/ui/button";
import { ActionMenu } from "@/components/ui/action-menu";
import { SearchInput } from "@/components/ui/search-input";
import { Select } from "@/components/ui/select";
import { OverviewMetricCard } from "@/components/planner/overview-metric-card";
import { MoodboardImage } from "./moodboard-image";
import { ChangeDecisionDialog } from "./change-decision-dialog";
import { EventDecisionDetails } from "./event-decision-details";
import { MAX_PINNED_DECISIONS, acceptEventDecisionChange, currentEventDecisions, decisionAttachment, decisionCategories, decisionCategoryLabel, decisionFacts, decisionIsSuperseded, eventDecisionState, pinEventDecision, respondToEventDecision } from "@/lib/event-decisions";
import { decisionDemo } from "@/lib/decision-demo";
import { updatePlannerEvent, type EventItem, type PlannerEvent } from "@/lib/planner-events";
import { usePlannerTeam } from "@/lib/planner-team";
import { cn } from "@/lib/utils/cn";

const labels = { "pending-planner": "Pending planner", confirmed: "Confirmed", "pending-client": "Pending client", "needs-discussion": "Needs discussion", discussing: "Discussing", changed: "Changed", "not-going-ahead": "Not going ahead" };
const categoryColors = ["bg-[#b68a27]", "bg-[#df920b]", "bg-[#5c7cbd]", "bg-[#b25179]", "bg-[#b49539]", "bg-[#89909e]"];
const categoryFilters = ["All", ...decisionCategories] as const;
const categoryIcons = {
  All: List,
  Budget: CircleDollarSign,
  Design: ImageIcon,
  Vendors: BriefcaseBusiness,
  Guests: UsersRound,
  "Venue & dates": Info,
  Programme: CalendarClock,
} satisfies Record<(typeof categoryFilters)[number], PhosphorIcon>;
const emptyDecision: EventItem = { id: "new-decision", title: "", decisionCategory: "Budget" };
function date(value?: string) { return value ? new Date(value.length === 10 ? value + "T12:00:00Z" : value).toLocaleDateString("en-NG", { day: "numeric", month: "short", year: "numeric", timeZone: "Africa/Lagos" }) : "Date not recorded"; }

export function EventDecisionsWorkspace({ event, demoOnly = false }: { event: PlannerEvent; demoOnly?: boolean }) {
  const team = usePlannerTeam(), author = team.find(member => member.isOwner)?.name || "Planner";
  const [demo, setDemo] = useState(demoOnly);
  const [examples, setExamples] = useState(() => decisionDemo(event));
  const source = demo ? examples : event, decisions = currentEventDecisions(source);
  const [category, setCategory] = useState<(typeof categoryFilters)[number]>("All"), [state, setState] = useState("all"), [query, setQuery] = useState("");
  const [recording, setRecording] = useState(false), [opened, setOpened] = useState<{ id: string; change?: boolean } | null>(null), [notice, setNotice] = useState("");
  const [page, setPage] = useState(1);
  useEffect(() => {
    const params = new URLSearchParams(window.location.search), decision = params.get("decision");
    if (!decision && params.get("demo") !== "1") return;
    const frame = requestAnimationFrame(() => { if (params.get("demo") === "1") setDemo(true); if (decision) setOpened({ id: decision }); });
    return () => cancelAnimationFrame(frame);
  }, [event.id]);
  const pendingClient = decisions.filter(item => eventDecisionState(item) === "pending-client").length;
  const pendingPlanner = decisions.filter(item => eventDecisionState(item) === "pending-planner").length;
  const metrics = [
    { label: "Total decisions", value: source.sections.decisions.length, filter: "all", icon: ClipboardCheck, tone: "sage" },
    { label: "Pending with client", value: pendingClient, filter: "pending-client", icon: UserRound, tone: "amber" },
    { label: "Pending with planner", value: pendingPlanner, filter: "pending-planner", icon: SlidersHorizontal, tone: "blue" },
  ] as const;
  const pins = (source.pinnedDecisionIds || []).filter(id => decisions.some(item => item.id === id));
  const showingPendingRequests = state === "pending-planner" && category === "All" && !query.trim();
  function status(item: EventItem) {
    const replacement = source.sections.decisions.find(next => next.supersedesDecisionId === item.id);
    return replacement && (replacement.designApproval?.state !== "awaiting-planner" || decisionIsSuperseded(source, replacement.id)) ? "changed" : item.decisionReviewState || eventDecisionState(item);
  }
  function matches(item: EventItem) { return (category === "All" || item.decisionCategory === category) && (state === "all" || status(item) === state) && (item.title + " " + (item.decisionRecord?.name || "") + " " + (item.designApproval?.by || "")).toLowerCase().includes(query.trim().toLowerCase()); }
  const pinned = pins.map(id => decisions.find(item => item.id === id)!).filter(matches);
  const filtered = (source.sections.decisions || []).slice().reverse().filter(item => !pins.includes(item.id) && matches(item));
  const currentPage = Math.min(page, Math.max(1, Math.ceil(filtered.length / 10))), shown = filtered.slice((currentPage - 1) * 10, currentPage * 10);
  function commit(recipe: (current: PlannerEvent) => PlannerEvent) {
    if (demo) { setExamples(recipe(examples)); return; }
    let found = false; updatePlannerEvent(event.id, current => { found = true; return recipe(current); });
    if (!found) throw Error("This event no longer exists.");
  }
  function act(work: () => void, message: string) {
    try { work(); setNotice(message); } catch (problem) { setNotice(problem instanceof Error ? problem.message : "This action could not be saved."); }
  }
  function accept(decision: EventItem) { act(() => commit(current => acceptEventDecisionChange(current, decision.id, decision.designApproval?.revision, author, new Date().toISOString())), "Change accepted. The previous wording remains in the log."); }
  function remind(decision: EventItem) { act(() => commit(current => respondToEventDecision(current, decision.id, decision.designApproval?.revision, "remind", author, new Date().toISOString())), demo ? "Example reminder added." : "Reminder added to the client preview. No email or push notification was sent."); }
  async function copyLink(id: string) {
    try { const url = new URL(window.location.href); url.searchParams.set("section", "decisions"); url.searchParams.set("decision", id); if (demo) url.searchParams.set("demo", "1"); else url.searchParams.delete("demo"); await navigator.clipboard.writeText(url.toString()); setNotice("Decision link copied."); }
    catch { setNotice("The link could not be copied. Please try again."); }
  }
  function switchMode(next: boolean) { setDemo(next); setCategory("All"); setState("all"); setQuery(""); setPage(1); setOpened(null); setRecording(false); setNotice(""); }

  function row(decision: EventItem, isPinned = false) {
    const state = status(decision), facts = decisionFacts(source, decision), attachment = decisionAttachment(source, decision), historical = decisionIsSuperseded(source, decision.id);
    const previous = source.sections.decisions.find(item => item.id === decision.supersedesDecisionId);
    const replacement = source.sections.decisions.find(item => item.supersedesDecisionId === decision.id);
    const record = decision.decisionRecord, categoryIndex = decisionCategories.indexOf(decision.decisionCategory || "Budget");
    const channel = decision.designApproval?.confirmedBy ? facts.how : record ? ({ "in-app": "in the app", whatsapp: "WhatsApp", call: "Call", "in-person": "In person", email: "Email" }[record.method]) : facts.how;
    const attribution = state === "pending-planner" && decision.designApproval?.state === "awaiting-planner" ? "Suggested by " + (record?.name || facts.who)
      : record?.decidedBy === "on-behalf" && !decision.designApproval?.confirmedBy ? "Recorded by " + record.recordedBy + " on the client’s behalf"
      : record?.decidedBy === "someone-else" ? "Decided by " + record.name
      : state === "pending-client" ? "Requested by " + facts.who : "Decided by " + facts.who;
    const timestamp = record && record.decidedOn !== record.recordedAt.slice(0, 10) && record.decidedBy === "on-behalf"
      ? "decided " + date(record.decidedOn) + " · recorded " + date(record.recordedAt) : date(facts.when);
    return <article key={decision.id} id={"decision-" + encodeURIComponent(decision.id)} data-decision-row={decision.id} className={cn("grid min-w-0 grid-cols-[14px_minmax(0,1fr)_auto] items-center gap-x-3 gap-y-2 border-t border-border-subtle px-4 py-3 sm:grid-cols-[14px_minmax(0,1fr)_38px_124px_78px_32px] sm:px-5", state === "pending-planner" ? "bg-[#fffcf5]" : state === "changed" ? "bg-[#fafbfc]" : "bg-white")}>
      <span className="flex items-center justify-center self-start pt-1.5">{isPinned ? <Pin className="size-3.5 text-[#bd943d]" weight="fill" aria-label="Pinned" /> : <span className={cn("size-1.5 rounded-full", categoryColors[categoryIndex] || "bg-text-tertiary")} title={decisionCategoryLabel(decision.decisionCategory)} />}</span>
      <div className="min-w-0">
        {previous && state === "pending-planner" && <p className="mb-1 text-[11px] leading-4 text-text-tertiary">{record?.name || source.clientName || "Client"} asked to change: <del>{previous.title}</del></p>}
        <button type="button" onClick={() => setOpened({ id: decision.id })} className={cn("block text-left text-sm font-medium leading-5 hover:text-brand-primary", state === "changed" && "text-text-tertiary line-through")}>{decision.title}</button>
        <p className="mt-1 text-xs leading-5 text-text-tertiary">{attribution} · {channel} · {timestamp}</p>
        {record?.note && <p className="mt-1 text-xs italic leading-5 text-text-secondary">“{record.note}”</p>}
        {previous && state === "confirmed" && <p className="mt-1 text-xs text-text-tertiary">Replaces: {previous.title}</p>}
        {replacement && <button type="button" onClick={() => setOpened({ id: replacement.id })} className="mt-1 inline-flex min-h-6 items-center text-xs font-medium text-brand-primary">→ See the new decision</button>}
      </div>
      <div className="hidden justify-end sm:col-start-3 sm:flex">{attachment ? <button type="button" aria-label={"View attachment for " + decision.title} onClick={() => setOpened({ id: decision.id })} className="relative size-9 overflow-hidden rounded-lg border border-border-subtle"><MoodboardImage source={attachment} alt={decision.title} sizes="36px" /></button> : decision.decisionSource?.kind === "proposal" || decision.decisionCategory === "Vendors" ? <span className="flex size-9 items-center justify-center rounded-lg border border-border-subtle bg-[#f8f9fa] text-text-tertiary"><ReceiptText className="size-4" aria-hidden="true" /></span> : null}</div>
      <span className={cn("col-start-3 row-start-1 w-fit rounded-full px-2.5 py-1 text-[11px] font-medium leading-4 sm:col-start-4 sm:row-auto sm:justify-self-end", state === "confirmed" ? "bg-[#e9f8ef] text-[#23864f]" : state === "pending-planner" ? "bg-[#fff5dc] text-[#af7b23]" : state === "changed" ? "border border-[#e1e4ec] bg-white text-text-tertiary" : "bg-[#f1f3f7] text-[#748097]")}>{labels[state]}</span>
      <div className="col-start-2 row-start-2 sm:col-start-5 sm:row-auto sm:justify-self-end">{!historical && decision.designApproval?.state === "awaiting-planner" ? <Button size="sm" className="min-h-8 px-3" aria-label="Accept change" disabled={Boolean(source.cancelledAt)} onClick={() => accept(decision)}>Accept</Button> : !historical && state === "pending-client" ? <Button size="sm" variant="outline" className="min-h-8 px-3" disabled={Boolean(source.cancelledAt)} onClick={() => remind(decision)}>Remind</Button> : null}</div>
      <div className="col-start-3 row-start-2 sm:col-start-6 sm:row-auto"><ActionMenu label={"Actions for " + decision.title} triggerClassName="size-8" contentClassName="w-48" items={[
        { label: isPinned ? "Unpin decision" : "Pin decision", icon: <Pin className="size-3.5" />, disabled: historical || Boolean(source.cancelledAt) || !isPinned && pins.length >= MAX_PINNED_DECISIONS, onSelect: () => act(() => commit(current => pinEventDecision(current, decision.id, !isPinned)), isPinned ? "Decision unpinned." : "Decision pinned.") },
        { label: "Change this decision", icon: <Pencil className="size-3.5" />, disabled: historical || Boolean(source.cancelledAt), onSelect: () => setOpened({ id: decision.id, change: true }) },
        { label: "Copy link", icon: <Copy className="size-3.5" />, onSelect: () => void copyLink(decision.id) },
      ]} /></div>
    </article>;
  }

  return <div className="space-y-4">
    <header className="flex flex-wrap items-center justify-between gap-3">
      <div className="flex flex-wrap items-center gap-3">
        <h2 className="text-lg font-semibold">Decisions</h2>
        {demo ? <span className="rounded-full bg-[#fff5dc] px-2 py-1 text-[11px] font-medium text-[#805e22]">Sample decisions</span>
          : <span className="inline-flex items-center gap-1 rounded-full bg-[#eef6ef] px-2 py-1 text-[11px] font-medium text-brand-primary"><UsersRound className="size-3" />Shared with client</span>}
      </div>
      <div className="flex flex-wrap gap-2">
        {!demoOnly && <Button size="sm" variant="outline" onClick={() => switchMode(!demo)}>{demo ? "Back to event log" : "Try sample decisions"}</Button>}
        <Button size="sm" disabled={Boolean(source.cancelledAt)} leadingIcon={<Plus className="size-3.5" />} onClick={() => setRecording(true)}>{demo ? "Record a sample decision" : "Record a decision"}</Button>
      </div>
    </header>
    {demo && <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#d7e4d8] bg-[#f2f7ef] px-4 py-3 text-xs text-[#55715b]">
      <p>Try pinning a decision, logging a reminder or accepting a change. Your changes stay in this preview.</p>
      <button type="button" onClick={() => { setExamples(decisionDemo(event)); setNotice(""); }} className="min-h-7 font-semibold underline">Reset examples</button>
    </div>}
    <section aria-label="Decision summary" className="grid grid-cols-3 gap-2 sm:gap-3">
      {metrics.map(({ label, value, filter, icon, tone }) => <OverviewMetricCard key={filter} label={label} value={value} icon={icon} tone={tone} pressed={state === filter} onClick={() => { setState(filter); setPage(1); }}
        compact readable animate={false} className="p-2.5 sm:p-4 [&>div:first-child]:w-full max-sm:[&>div:first-child]:min-h-[5.25rem] max-sm:[&>div:first-child]:flex-col-reverse max-sm:[&>div:first-child]:justify-end max-sm:[&>div:first-child>span:first-child]:text-xs" />)}
    </section>
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div role="group" aria-label="Decision categories" className="flex flex-wrap gap-1.5">
        {categoryFilters.map(value => {
          const Icon = categoryIcons[value];
          return <button key={value} type="button" aria-pressed={category === value} onClick={() => { setCategory(value); setPage(1); }} className={cn("inline-flex min-h-8 items-center gap-1.5 rounded-full border px-2.5 text-xs focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-primary", category === value ? "border-brand-primary bg-brand-primary font-semibold text-white" : "border-border-subtle bg-white text-text-secondary hover:bg-background-subtle")}>
            <Icon className="size-3.5 shrink-0" aria-hidden="true" />{value === "All" ? value : decisionCategoryLabel(value)}
          </button>;
        })}
      </div>
      <div className="flex w-full flex-wrap gap-2 sm:w-auto"><div className="w-52 shrink-0"><Select ariaLabel="Filter decisions by state" className="whitespace-nowrap" indicatorPosition="start" contentClassName="max-h-96" value={state} onValueChange={value => { setState(value); setPage(1); }} options={[{ value: "all", label: "Any state" }, ...Object.entries(labels).map(([value, label]) => ({ value, label }))]} /></div><div className="min-w-48 flex-1 sm:w-56"><SearchInput aria-label="Search decisions" placeholder="Search decisions" value={query} onChange={e => { setQuery(e.target.value); setPage(1); }} onClear={() => setQuery("")} /></div></div>
    </div>
    {pendingPlanner > 0 && <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#eed8a4] bg-[#fff9eb] px-3 py-2 text-xs"><p><span className="mr-2 inline-block size-1.5 rounded-full bg-[#df9b29]" /><strong className="font-semibold">{pendingPlanner} pending {pendingPlanner === 1 ? "request" : "requests"} for you</strong><span className="ml-2 text-text-tertiary">— {source.clientName || "Your client"} is waiting for your confirmation</span></p><button type="button" aria-pressed={showingPendingRequests} onClick={() => { setState(showingPendingRequests ? "all" : "pending-planner"); setCategory("All"); setQuery(""); setPage(1); }} className="min-h-7 whitespace-nowrap underline underline-offset-2">{showingPendingRequests ? "Show all decisions" : "Show only these"}</button></div>}
    {notice && <p role="status" className="rounded-lg bg-[#edf5ed] px-3 py-2 text-xs text-brand-primary">{notice}</p>}
    <div className="overflow-hidden rounded-xl border border-border-subtle bg-white">
      {pinned.length > 0 && <><h3 className="bg-[#f7f8fb] px-4 py-2 text-[10px] font-medium uppercase tracking-wide text-text-tertiary">Pinned · {pins.length} of {MAX_PINNED_DECISIONS}</h3>{pinned.map(item => row(item, true))}</>}
      <h3 className={cn("bg-[#f7f8fb] px-4 py-2 text-[10px] font-medium uppercase tracking-wide text-text-tertiary", pinned.length > 0 && "border-t border-border-subtle")}>Decision log</h3>
      {shown.map(item => row(item))}
      {!shown.length && !pinned.length && <div className="px-5 py-12 text-center"><Clock3 className="mx-auto size-7 text-text-tertiary" /><h3 className="mt-3 text-sm font-semibold">{source.sections.decisions.length ? "No decisions match this view" : "No decisions yet"}</h3><p className="mx-auto mt-2 max-w-md text-xs leading-5 text-text-secondary">{source.sections.decisions.length ? "Try a different category, state or search." : "Mood board approvals and proposal choices appear here. You can also record a decision made outside the app."}</p></div>}
    </div>
    {filtered.length > 10 && <nav aria-label="Decision pages" className="flex items-center justify-between text-xs text-text-secondary"><span>{(currentPage - 1) * 10 + 1}–{Math.min(currentPage * 10, filtered.length)} of {filtered.length}</span><div className="flex gap-2"><Button size="sm" variant="outline" disabled={currentPage === 1} onClick={() => setPage(currentPage - 1)}>Previous</Button><Button size="sm" variant="outline" disabled={currentPage * 10 >= filtered.length} onClick={() => setPage(currentPage + 1)}>Next</Button></div></nav>}
    {recording && <ChangeDecisionDialog event={source} decision={emptyDecision} recordNew onUpdate={demo ? commit : undefined} onClose={() => setRecording(false)} onSaved={() => { setRecording(false); setNotice(demo ? "Example decision recorded." : "Decision recorded and available in the client preview."); }} />}
    {opened && <EventDecisionDetails key={opened.id + ":" + opened.change} event={source} decisionId={opened.id} startChanging={opened.change} onUpdate={demo ? commit : undefined} onClose={() => setOpened(null)} />}
  </div>;
}
