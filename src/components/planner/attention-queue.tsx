"use client";
import { Input } from "@/components/ui/input";


import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ClipboardCheck, MessageCircleReply, MessageSquareText, Wallet } from "@/components/ui/icons";
import { Select } from "@/components/ui/select";
import { budgetContext, legacyBudgetItems, useBudgetStore } from "@/lib/planner-budget";
import { openClientInquiries, resolvePlannerInquiry, usePlannerInquiries, type PlannerInquiry } from "@/lib/planner-business";
import { dashboardPayments } from "@/lib/planner-dashboard";
import { localEventToday } from "@/lib/event-weather";
import { attentionDateRange, attentionInRange } from "@/lib/attention-date-range";
import { completePlannerTask, updatePlannerEvent, formatEventDate, isEventCancelled, isTaskActive, isTaskComplete, usePlannerEvents } from "@/lib/planner-events";
import { respondToVendorReply, usePlannerVendorReplies, type PlannerVendorReply } from "@/lib/planner-vendor-replies";
import { bookVendorReplyQuote } from "@/lib/event-quote-store";
import { QuoteChangeNotice, type QuoteNotice } from "@/components/planner/budget/quote-change-notice";
import { cn } from "@/lib/utils/cn";
import { AttentionTaskTable } from "./attention-task-table";
import { AttentionActionRow } from "./attention-action-row";
import { AttentionDateFilter } from "./attention-date-filter";
import { InquiryList } from "./inquiry-list";
import { InquiryDetailDialog } from "./inquiry-detail-dialog";
import { AttentionListDialog, VendorReplyDialog } from "./attention-list-dialog";
import { AttentionPagination } from "./attention-pagination";
import { AttentionPaymentTable } from "./attention-payment-table";
import { AttentionTaskDialog } from "./attention-task-dialog";
import { LogBudgetPayment } from "./budget/log-budget-payment";
import { attentionExamples, type AttentionItem, type AttentionTab } from "./attention-queue-items";

export function AttentionQueue({ inquiriesOnly = false }: { inquiriesOnly?: boolean } = {}) {
  const router = useRouter();
  const events = usePlannerEvents(), budget = useBudgetStore(), inquiries = usePlannerInquiries(), replies = usePlannerVendorReplies();
  const [allOpen, setAllOpen] = useState(false);
  const [selectedReply, setSelectedReply] = useState<PlannerVendorReply | null>(null);
  const [tab, setTab] = useState<AttentionTab>(inquiriesOnly ? "inquiries" : "tasks");
  const [eventFilter, setEventFilter] = useState("all");
  const [selected, setSelected] = useState<PlannerInquiry | null>(null);
  const [selectedTask, setSelectedTask] = useState<AttentionItem | null>(null);
  const [selectedPayment, setSelectedPayment] = useState<AttentionItem | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [undoTask, setUndoTask] = useState<AttentionItem | null>(null);
  const [bookingNotice, setBookingNotice] = useState<QuoteNotice | null>(null);
  const [datePreset, setDatePreset] = useState("all");
  const [rangeStart, setRangeStart] = useState("");
  const [rangeEnd, setRangeEnd] = useState("");
  const [pagination, setPagination] = useState({ key: "", page: 1 });
  useEffect(() => {
    function selectCategory(event: Event) {
      const { tab: next, start, end } = (event as CustomEvent<{ tab: AttentionTab; start?: string; end?: string }>).detail;
      if (!["tasks", "payments", "inquiries", "vendors"].includes(next)) return;
      setTab(next); setEventFilter("all"); setDatePreset(start && end ? "custom" : "all"); setRangeStart(start || ""); setRangeEnd(end || ""); setAllOpen(false);
    }
    window.addEventListener("nxtevnt:overview-attention", selectCategory);
    return () => window.removeEventListener("nxtevnt:overview-attention", selectCategory);
  }, []);
  const today = localEventToday();
  const dateRange = attentionDateRange(datePreset, rangeStart, rangeEnd, today);
  const activeEvents = events.filter(event => event.stage !== "prospect" && !isEventCancelled(event));
  const replyEvent = activeEvents.find(event => event.id === selectedReply?.eventId);
  const replyBudget = replyEvent ? budgetContext(events, budget, replyEvent.id, replyEvent.currency || "NGN") : { groups: [], items: [] };
  const selectedEvent = activeEvents.some(event => event.id === eventFilter) ? eventFilter : "all";
  const tasks = activeEvents.filter(event => selectedEvent === "all" || event.id === selectedEvent).flatMap(event => event.sections.tasks.filter(task => isTaskActive(task) && !isTaskComplete(task)).map(task => ({ ...task, event }))).sort((a, b) => (a.dueDate || "9999").localeCompare(b.dueDate || "9999") || Number(b.priority === "high") - Number(a.priority === "high"));
  const budgetItems = [...budget.items, ...legacyBudgetItems(events, budget)];
  const payments = dashboardPayments(events, budgetItems).filter(payment => selectedEvent === "all" || payment.event.id === selectedEvent);
  const clientInquiries = openClientInquiries(inquiries, events).filter(inquiry => selectedEvent === "all" || inquiry.eventId === selectedEvent).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const unreadReplies = replies.filter(reply => reply.status === "unread" && activeEvents.some(event => event.id === reply.eventId) && (selectedEvent === "all" || reply.eventId === selectedEvent)).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const sampleEvent = activeEvents.find(event => (event.currency || "NGN") === "NGN");
  const exampleReplies = !replies.length && sampleEvent && (selectedEvent === "all" || selectedEvent === sampleEvent.id) && !budget.items.some(item => item.id === `vendor-quote:sample-attention-vendor-${sampleEvent.id}`) ? attentionExamples(today, sampleEvent).vendors : [];
  const items: Record<AttentionTab, AttentionItem[]> = {
    tasks: tasks.map(task => ({ id: task.id, title: task.title, context: task.event.name, detail: task.dueDate ? `${task.dueDate < today ? "Overdue" : "Due"} ${formatEventDate(task.dueDate, { day: "numeric", month: "short", year: "numeric" })}` : "No due date", overdue: Boolean(task.dueDate && task.dueDate < today), task, eventId: task.event.id, event: task.event })),
    payments: payments.map(payment => ({ id: payment.id, filterDate: payment.date, title: payment.title, context: payment.event.name, detail: payment.date, overdue: payment.date < today, budgetItem: budgetItems.find(item => item.id === payment.itemId), paymentAmount: payment.amount, paymentLabel: payment.label, eventId: payment.event.id, event: payment.event })),
    inquiries: clientInquiries.map(inquiry => ({ id: inquiry.id, title: inquiry.subject, context: inquiry.name, detail: `Received ${formatEventDate(inquiry.createdAt.slice(0, 10), { day: "numeric", month: "short", year: "numeric" })}`, inquiry })),
    vendors: [...unreadReplies.map(reply => ({ id: reply.id, title: reply.subject, context: `${reply.vendor} · ${activeEvents.find(event => event.id === reply.eventId)!.name}`, detail: `Received ${formatEventDate(reply.createdAt.slice(0, 10), { day: "numeric", month: "short", year: "numeric" })}`, vendorReply: reply, eventId: reply.eventId, event: activeEvents.find(event => event.id === reply.eventId) })), ...exampleReplies],
  };
  const displayItems = (category: AttentionTab) => items[category].filter(item => attentionInRange(item, dateRange));
  const visible = displayItems(tab);
  const pageKey = `${tab}:${selectedEvent}:${datePreset}:${rangeStart}:${rangeEnd}`;
  const page = Math.min(pagination.key === pageKey ? pagination.page : 1, Math.max(1, Math.ceil(visible.length / 5)));
  const rows = visible.slice((page - 1) * 5, page * 5);
  const taskEvent = activeEvents.find(event => event.id === selectedTask?.eventId);
  const task = taskEvent?.sections.tasks.find(entry => entry.id === selectedTask?.id);
  const paymentItem = budgetItems.find(item => item.id === selectedPayment?.budgetItem?.id);
  const Icon = tab === "tasks" ? ClipboardCheck : tab === "payments" ? Wallet : tab === "vendors" ? MessageCircleReply : MessageSquareText;
  const empty = tab === "tasks" ? ["No upcoming tasks", "Tasks you add to your events will appear here, with the nearest deadlines first."] : tab === "payments" ? ["No upcoming payments", "Add a due date or installment to a budget item to track it here."] : tab === "vendors" ? ["No unread vendor replies", "Vendor replies will appear here when they arrive."] : ["No open client inquiries", "Client inquiries and leads will appear here until they become events or are closed."];
  const tabLabels = { tasks: "Tasks due", payments: "Vendor payments", inquiries: "Client inquiries", vendors: "Vendor replies" };
  function completeTask(item: AttentionItem) {
    if (!item.eventId || !item.task) return;
    try { completePlannerTask(item.eventId, item.id); setUndoTask(item); setError(""); setNotice("Task completed."); }
    catch (problem) { setError(problem instanceof Error ? problem.message : "This task couldn’t be completed."); }
  }
  function undoCompletion() {
    if (!undoTask?.eventId || !undoTask.task) return;
    const previous = undoTask.task;
    try {
      let restored = false;
      updatePlannerEvent(undoTask.eventId, event => {
        if (isEventCancelled(event)) throw Error("Reopen the event before changing its tasks.");
        const current = event.sections.tasks.find(task => task.id === previous.id);
        if (!current || !isTaskComplete(current)) throw Error("This task has changed. Open it to check its current status.");
        restored = true;
        return { ...event, sections: { ...event.sections, tasks: event.sections.tasks.map(task => task.id === previous.id && isTaskComplete(task) ? { ...task, status: previous.status, done: previous.done } : task) } };
      });
      if (!restored) throw Error("This event is no longer available.");
      setUndoTask(null); setNotice("Task restored."); setError("");
    } catch (problem) { setError(problem instanceof Error ? problem.message : "The task couldn’t be restored."); }
  }
  function openItem(item: AttentionItem) {
    setAllOpen(false); setError("");
    if (item.inquiry?.kind === "lead" && events.some(event => event.id === item.id && event.stage === "prospect")) { router.push(`/planner/events/${item.id}`); return; }
    if (item.task) setSelectedTask(item);
    else if (item.budgetItem) setSelectedPayment(item);
    else if (item.vendorReply) setSelectedReply(item.vendorReply);
    else setSelected(item.inquiry || null);
  }
  return <>
    <section id="overview-attention" className="scroll-mt-6 flex min-h-[460px] min-w-0 flex-col overflow-hidden rounded-2xl border border-border-subtle bg-white" aria-labelledby="attention-title">
      <div className="grid shrink-0 gap-3 px-5 pt-5 sm:px-6 xl:grid-cols-[minmax(0,1fr)_auto]"><div><h2 id="attention-title" className="text-lg font-semibold tracking-tight">{inquiriesOnly ? "Client inquiries" : "Needs your attention"}</h2><p className="mt-1 text-sm text-text-secondary">{inquiriesOnly ? "Open client inquiries and leads" : "Your next actions, nearest deadlines first."}</p></div>{!inquiriesOnly && <div className="flex min-w-0 gap-2"><div className="w-1/2 min-w-0 max-w-44 shrink-0 sm:w-44"><Select ariaLabel="Filter attention by event" value={selectedEvent} onValueChange={setEventFilter} options={[{ label: "All events", value: "all" }, ...activeEvents.map(event => ({ label: event.name, value: event.id }))]} className="h-10 w-full min-w-0 max-w-full overflow-hidden text-sm [&>span:first-child]:min-w-0 [&>span:first-child]:flex-1 [&>span:first-child]:truncate" /></div><AttentionDateFilter preset={datePreset} onPreset={setDatePreset} /></div>}</div>
      {!inquiriesOnly && datePreset === "custom" && <div role="group" aria-label="Attention date range" className="mx-5 mt-3 grid shrink-0 grid-cols-2 gap-3 rounded-xl border border-border-subtle bg-[#f8faf8] p-3 sm:mx-6"><label className="min-w-0 text-sm font-medium text-text-secondary">From<Input type="date" aria-label="Attention start date" value={rangeStart} max={rangeEnd || undefined} onChange={event => setRangeStart(event.target.value)} className="mt-1 h-10 w-full min-w-0 rounded-lg border border-border-default bg-white px-2 text-sm" /></label><label className="min-w-0 text-sm font-medium text-text-secondary">To<Input type="date" aria-label="Attention end date" value={rangeEnd} min={rangeStart || undefined} onChange={event => setRangeEnd(event.target.value)} className="mt-1 h-10 w-full min-w-0 rounded-lg border border-border-default bg-white px-2 text-sm" /></label></div>}
      {!inquiriesOnly && datePreset !== "all" && <div className="mt-2 flex shrink-0 flex-wrap items-center justify-between gap-2 px-5 text-sm text-text-secondary sm:px-6"><p role={dateRange.valid ? "status" : "alert"}>{dateRange.valid ? `${tab === "tasks" || tab === "payments" ? "Due dates" : "Received dates"} · ${dateRange.label}` : "Choose an end date on or after the start date."}</p><button type="button" onClick={() => { setDatePreset("all"); setRangeStart(""); setRangeEnd(""); }} className="min-h-8 font-semibold text-brand-primary hover:underline">Clear date filter</button></div>}
      {!inquiriesOnly && <div className="mx-3 mb-3 mt-4 grid shrink-0 grid-cols-2 gap-1 rounded-xl border border-border-subtle bg-[#f3f5f4] p-1 sm:grid-cols-4" role="tablist" aria-label="Attention categories">{(["tasks", "payments", "inquiries", "vendors"] as const).map(id => <button key={id} type="button" role="tab" id={`attention-${id}`} aria-selected={tab === id} aria-controls="attention-content" onClick={() => { setTab(id); if (typeof window !== "undefined") window.dispatchEvent(new CustomEvent("nxtevnt:attention-tab-changed", { detail: id })); setError(""); }} className={cn("inline-flex min-h-11 min-w-0 items-center justify-center gap-2 rounded-lg border px-2 py-2 text-sm font-medium", tab === id ? "border-[#d9e4dc] bg-white font-semibold text-brand-primary shadow-sm" : "border-transparent text-text-secondary hover:bg-white/70 hover:text-text-primary")}><span>{tabLabels[id]}</span><span aria-label={`${displayItems(id).length} actions`} className="rounded-full bg-[#f0f3f0] px-1.5 py-0.5 text-sm font-medium tabular-nums">{displayItems(id).length}</span></button>)}</div>}
      {notice && <div role="status" className="mx-5 mt-3 rounded-xl bg-[#edf6ef] px-4 py-3 text-sm text-brand-primary sm:mx-6">{notice}{undoTask && <button type="button" onClick={undoCompletion} className="ml-3 min-h-9 rounded-lg px-2 font-semibold underline underline-offset-2">Undo</button>}</div>}
      {error && !selectedReply && <p role="alert" className="mx-5 mt-3 text-sm text-error">{error}</p>}
      <div key={pageKey} role={inquiriesOnly ? "region" : "tabpanel"} id="attention-content" aria-labelledby={inquiriesOnly ? "attention-title" : `attention-${tab}`} className="min-h-0 flex-1">
        {rows.length ? inquiriesOnly ? <div className="px-5 sm:px-6"><InquiryList items={rows} onOpen={openItem} /></div> : tab === "tasks" ? <AttentionTaskTable items={rows} onOpen={openItem} onComplete={completeTask} /> : tab === "payments" ? <AttentionPaymentTable items={rows} onOpen={openItem} /> : <div className="relative overflow-x-auto"><div className="min-w-[780px] divide-y divide-border-subtle px-3">{rows.map(item => <AttentionActionRow key={item.id} item={item} tab={tab} onOpen={openItem} />)}</div></div> : <div className="flex min-h-80 flex-col items-center justify-center px-6 py-8 text-center"><span className={cn("flex size-12 items-center justify-center rounded-2xl", tab === "tasks" ? "bg-[#f2eef8] text-[#80669a]" : tab === "payments" ? "bg-[#fcf2e3] text-[#976e38]" : "bg-[#edf4fa] text-[#4c7696]")}><Icon weight="duotone" className="size-6" aria-hidden="true" /></span><h3 className="mt-4 text-sm font-semibold">{empty[0]}</h3><p className="mt-2 max-w-sm text-sm leading-6 text-text-secondary">{empty[1]}</p></div>}
      </div>
      <div className="mt-auto flex flex-wrap items-center justify-between border-t border-border-subtle"><AttentionPagination total={visible.length} pageSize={5} page={page} onPage={page => setPagination({ key: pageKey, page })} /><button type="button" aria-label={`See all ${tabLabels[tab].toLowerCase()}`} onClick={() => setAllOpen(true)} className="mx-5 min-h-10 text-sm font-semibold text-brand-primary hover:underline">See all →</button></div>
    </section>
    <AttentionListDialog key={pageKey} open={allOpen} title={`All ${tabLabels[tab].toLowerCase()}`} description={`${selectedEvent === "all" ? "All events" : activeEvents.find(event => event.id === selectedEvent)?.name || "Selected event"} · ${dateRange.label}`} items={visible} tab={tab} onComplete={completeTask} undoAction={undoTask ? undoCompletion : undefined} onClose={() => setAllOpen(false)} onOpen={openItem} />
    {task && taskEvent && <AttentionTaskDialog task={task} event={taskEvent} onClose={() => setSelectedTask(null)} onCompleted={() => { setUndoTask(selectedTask); setNotice("Task completed."); }} />}
    {paymentItem && <LogBudgetPayment key={selectedPayment!.id} item={paymentItem} initialAmount={selectedPayment!.paymentAmount} initialPath="record" onClose={() => setSelectedPayment(null)} onSaved={() => { setSelectedPayment(null); setUndoTask(null); setNotice("Payment recorded. The installment and balance are up to date."); }} />}
    <VendorReplyDialog reply={selectedReply} event={replyEvent} groups={replyBudget.groups} items={replyBudget.items} error={error} onClose={() => setSelectedReply(null)} onDecline={() => {
      if (!selectedReply) return;
      try { respondToVendorReply(selectedReply, "declined", `Thank you for your quote. We won’t be proceeding with this booking for ${replyEvent?.name || "this event"}.`); setSelectedReply(null); setUndoTask(null); setNotice("Quote declined. The vendor has an update in their workspace."); } catch { setError("The reply could not be updated. Please try again."); }
    }} onSendMessage={(body, channels) => {
      if (!selectedReply) return;
      respondToVendorReply(selectedReply, "message", body, channels);
    }} onAddQuote={(destination, replace) => {
      if (!selectedReply || !replyEvent) throw Error("The event for this reply isn’t available.");
      const undo = bookVendorReplyQuote(selectedReply, destination, replace);
      setSelectedReply(null);
      setError("");
      setBookingNotice({ message: "Vendor booked and added to the event budget.", undo });
    }} />
    <QuoteChangeNotice notice={bookingNotice} onChange={setBookingNotice} />
    <InquiryDetailDialog inquiry={selected} error={error} onClose={() => setSelected(null)} onResolve={() => {
      if (!selected) return;
      try { resolvePlannerInquiry(selected.id); setSelected(null); setUndoTask(null); setNotice("Inquiry closed."); } catch { setError("This inquiry couldn’t be updated. Please try again."); }
    }} />
  </>;
}
