"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ClipboardCheck, MessageCircleReply, MessageSquareText, Wallet } from "@/components/ui/icons";
import { Select } from "@/components/ui/select";
import { budgetContext, importBudgetData, legacyBudgetItems, useBudgetStore } from "@/lib/planner-budget";
import { openClientInquiries, resolvePlannerInquiry, usePlannerInquiries, type PlannerInquiry } from "@/lib/planner-business";
import { dashboardPayments } from "@/lib/planner-dashboard";
import { localEventToday } from "@/lib/event-weather";
import { attentionDateRange, attentionInRange } from "@/lib/attention-date-range";
import { formatEventDate, isEventCancelled, isTaskActive, isTaskComplete, usePlannerEvents } from "@/lib/planner-events";
import { respondToVendorReply, usePlannerVendorReplies, type PlannerVendorReply } from "@/lib/planner-vendor-replies";
import { vendorQuoteBudgetChange } from "@/lib/vendor-quote-budget";
import { cn } from "@/lib/utils/cn";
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
  const [datePreset, setDatePreset] = useState("all");
  const [rangeStart, setRangeStart] = useState("");
  const [rangeEnd, setRangeEnd] = useState("");
  const [pagination, setPagination] = useState({ key: "", page: 1 });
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
    tasks: tasks.map(task => ({ id: task.id, title: task.title, context: task.event.name, detail: task.dueDate ? `${task.dueDate < today ? "Overdue" : "Due"} ${formatEventDate(task.dueDate, { day: "numeric", month: "short", year: "numeric" })}` : "No due date", overdue: Boolean(task.dueDate && task.dueDate < today), task, eventId: task.event.id })),
    payments: payments.map(payment => ({ id: payment.id, filterDate: payment.date, title: payment.title, context: payment.event.name, detail: payment.date, overdue: payment.date < today, budgetItem: budgetItems.find(item => item.id === payment.itemId), paymentAmount: payment.amount, paymentLabel: payment.label, eventId: payment.event.id })),
    inquiries: clientInquiries.map(inquiry => ({ id: inquiry.id, title: inquiry.subject, context: inquiry.name, detail: `Received ${formatEventDate(inquiry.createdAt.slice(0, 10), { day: "numeric", month: "short" })}`, inquiry })),
    vendors: [...unreadReplies.map(reply => ({ id: reply.id, title: reply.subject, context: `${reply.vendor} · ${activeEvents.find(event => event.id === reply.eventId)!.name}`, detail: `Received ${formatEventDate(reply.createdAt.slice(0, 10), { day: "numeric", month: "short" })}`, vendorReply: reply, eventId: reply.eventId })), ...exampleReplies],
  };
  const displayItems = (category: AttentionTab) => items[category].filter(item => attentionInRange(item, dateRange));
  const visible = displayItems(tab);
  const pageKey = `${tab}:${selectedEvent}:${datePreset}:${rangeStart}:${rangeEnd}`;
  const page = Math.min(pagination.key === pageKey ? pagination.page : 1, Math.max(1, Math.ceil(visible.length / 10)));
  const rows = visible.slice((page - 1) * 10, page * 10);
  const taskEvent = activeEvents.find(event => event.id === selectedTask?.eventId);
  const task = taskEvent?.sections.tasks.find(entry => entry.id === selectedTask?.id);
  const paymentItem = budgetItems.find(item => item.id === selectedPayment?.budgetItem?.id);
  const Icon = tab === "tasks" ? ClipboardCheck : tab === "payments" ? Wallet : tab === "vendors" ? MessageCircleReply : MessageSquareText;
  const empty = tab === "tasks" ? ["No upcoming tasks", "Tasks you add to your events will appear here, with the nearest deadlines first."] : tab === "payments" ? ["No upcoming payments", "Add a due date or installment to a booked vendor’s budget item to track it here."] : tab === "vendors" ? ["No unread vendor replies", "Vendor replies will appear here when they arrive."] : ["No open client inquiries", "Client inquiries and leads will appear here until they become events or are closed."];
  const tabLabels = { tasks: "Upcoming tasks", payments: "Upcoming payments", inquiries: "Client inquiries", vendors: "Vendor replies" };
  function openItem(item: AttentionItem) {
    setAllOpen(false); setError("");
    if (item.inquiry?.kind === "lead" && events.some(event => event.id === item.id && event.stage === "prospect")) { router.push(`/planner/events/${item.id}`); return; }
    if (item.task) setSelectedTask(item);
    else if (item.budgetItem) setSelectedPayment(item);
    else if (item.vendorReply) setSelectedReply(item.vendorReply);
    else setSelected(item.inquiry || null);
  }
  return <>
    <section className="flex min-h-[560px] min-w-0 flex-col overflow-hidden rounded-2xl border border-border-subtle bg-white" aria-labelledby="attention-title">
      <div className="grid shrink-0 gap-3 px-5 pt-5 sm:px-6 xl:grid-cols-[minmax(0,1fr)_auto]"><div><h2 id="attention-title" className="text-lg font-semibold tracking-tight">{inquiriesOnly ? "Client inquiries" : "Needs your attention"}</h2><p className="mt-1 text-sm text-text-secondary">{inquiriesOnly ? "Open client inquiries and leads" : "Your next actions, nearest deadlines first."}</p></div>{!inquiriesOnly && <div className="flex min-w-0 gap-2"><div className="min-w-0 flex-1 sm:w-44 sm:flex-none"><Select ariaLabel="Filter attention by event" value={selectedEvent} onValueChange={setEventFilter} options={[{ label: "All events", value: "all" }, ...activeEvents.map(event => ({ label: event.name, value: event.id }))]} className="h-10 text-sm [&>span:first-child]:truncate" /></div><AttentionDateFilter preset={datePreset} onPreset={setDatePreset} /></div>}</div>
      {!inquiriesOnly && datePreset === "custom" && <div role="group" aria-label="Attention date range" className="mx-5 mt-3 grid shrink-0 grid-cols-2 gap-3 rounded-xl border border-border-subtle bg-[#f8faf8] p-3 sm:mx-6"><label className="min-w-0 text-xs font-medium text-text-secondary">From<input type="date" aria-label="Attention start date" value={rangeStart} max={rangeEnd || undefined} onChange={event => setRangeStart(event.target.value)} className="mt-1 h-10 w-full min-w-0 rounded-lg border border-border-default bg-white px-2 text-sm" /></label><label className="min-w-0 text-xs font-medium text-text-secondary">To<input type="date" aria-label="Attention end date" value={rangeEnd} min={rangeStart || undefined} onChange={event => setRangeEnd(event.target.value)} className="mt-1 h-10 w-full min-w-0 rounded-lg border border-border-default bg-white px-2 text-sm" /></label></div>}
      {!inquiriesOnly && datePreset !== "all" && <div className="mt-2 flex shrink-0 flex-wrap items-center justify-between gap-2 px-5 text-xs text-text-secondary sm:px-6"><p role={dateRange.valid ? "status" : "alert"}>{dateRange.valid ? `${tab === "tasks" || tab === "payments" ? "Due dates" : "Received dates"} · ${dateRange.label}` : "Choose an end date on or after the start date."}</p><button type="button" onClick={() => { setDatePreset("all"); setRangeStart(""); setRangeEnd(""); }} className="min-h-8 font-semibold text-brand-primary hover:underline">Clear date filter</button></div>}
      {!inquiriesOnly && <div className="mt-4 flex shrink-0 gap-4 overflow-x-auto border-b border-border-subtle px-5 sm:px-6" role="tablist" aria-label="Attention categories">{(["tasks", "payments", "inquiries", "vendors"] as const).map(id => <button key={id} type="button" role="tab" id={`attention-${id}`} aria-selected={tab === id} aria-controls="attention-content" onClick={() => { setTab(id); setError(""); }} className={cn("inline-flex min-h-11 shrink-0 items-center gap-2 border-b-2 text-sm font-semibold", tab === id ? "border-brand-primary text-brand-primary" : "border-transparent text-text-secondary hover:text-text-primary")}><span>{tabLabels[id]}</span><span aria-label={`${displayItems(id).length} actions`} className="rounded-full bg-[#f0f3f0] px-1.5 py-0.5 text-xs font-medium tabular-nums">{displayItems(id).length}</span></button>)}</div>}
      {notice && <p role="status" className="mx-5 mt-3 rounded-xl bg-[#edf6ef] px-4 py-3 text-sm text-brand-primary sm:mx-6">{notice}</p>}
      <div key={pageKey} role={inquiriesOnly ? "region" : "tabpanel"} id="attention-content" aria-labelledby={inquiriesOnly ? "attention-title" : `attention-${tab}`} className="min-h-0 flex-1">
        {rows.length ? inquiriesOnly ? <div className="px-5 sm:px-6"><InquiryList items={rows} onOpen={openItem} /></div> : tab === "payments" ? <AttentionPaymentTable items={rows} onOpen={openItem} /> : <div className="divide-y divide-border-subtle px-5 sm:px-6">{rows.map(item => <AttentionActionRow key={item.id} item={item} tab={tab} onOpen={openItem} />)}</div> : <div className="flex min-h-80 flex-col items-center justify-center px-6 py-8 text-center"><span className={cn("flex size-12 items-center justify-center rounded-2xl", tab === "tasks" ? "bg-[#f2eef8] text-[#80669a]" : tab === "payments" ? "bg-[#fcf2e3] text-[#976e38]" : "bg-[#edf4fa] text-[#4c7696]")}><Icon weight="duotone" className="size-6" aria-hidden="true" /></span><h3 className="mt-4 text-sm font-semibold">{empty[0]}</h3><p className="mt-2 max-w-sm text-sm leading-6 text-text-secondary">{empty[1]}</p></div>}
      </div>
      <div className="mt-auto flex flex-wrap items-center justify-between border-t border-border-subtle"><AttentionPagination total={visible.length} page={page} onPage={page => setPagination({ key: pageKey, page })} /><button type="button" aria-label={`See all ${tabLabels[tab].toLowerCase()}`} onClick={() => setAllOpen(true)} className="mx-5 min-h-10 text-xs font-semibold text-brand-primary hover:underline">See all →</button></div>
    </section>
    <AttentionListDialog key={pageKey} open={allOpen} title={`All ${tabLabels[tab].toLowerCase()}`} description={`${selectedEvent === "all" ? "All events" : activeEvents.find(event => event.id === selectedEvent)?.name || "Selected event"} · ${dateRange.label}`} items={visible} tab={tab} onClose={() => setAllOpen(false)} onOpen={openItem} />
    {task && taskEvent && <AttentionTaskDialog task={task} event={taskEvent} onClose={() => setSelectedTask(null)} onCompleted={() => setNotice("Task completed. Your event plan has been updated.")} />}
    {paymentItem && <LogBudgetPayment key={selectedPayment!.id} item={paymentItem} initialAmount={selectedPayment!.paymentAmount} initialPath="app" onClose={() => setSelectedPayment(null)} onSaved={() => { setSelectedPayment(null); setNotice("Payment recorded. The installment and balance are up to date."); }} />}
    <VendorReplyDialog reply={selectedReply} event={replyEvent} groups={replyBudget.groups} items={replyBudget.items} error={error} onClose={() => setSelectedReply(null)} onDecline={() => {
      if (!selectedReply) return;
      try { respondToVendorReply(selectedReply, "declined", `Thank you for your quote. We won’t be proceeding with this booking for ${replyEvent?.name || "this event"}.`); setSelectedReply(null); setNotice("Quote declined. The vendor has an update in their workspace."); } catch { setError("The reply could not be updated. Please try again."); }
    }} onSendMessage={body => {
      if (!selectedReply) return;
      respondToVendorReply(selectedReply, "message", body);
    }} onAddQuote={destination => {
      if (!selectedReply || !replyEvent) throw Error("The event for this reply isn’t available.");
      const change = vendorQuoteBudgetChange(selectedReply, replyEvent, replyBudget.groups, replyBudget.items, destination);
      importBudgetData(change.groups, change.items);
      respondToVendorReply(selectedReply, "accepted", `Your quote for ${replyEvent.name} has been accepted. You are booked for ${destination.itemName || replyBudget.items.find(item => item.id === destination.itemId)?.name || selectedReply.requestedService || selectedReply.subject}.`);
      setSelectedReply(null); setError(""); setNotice("Vendor booked and added to the event budget. Confirmation is in the vendor’s workspace.");
    }} />
    <InquiryDetailDialog inquiry={selected} error={error} onClose={() => setSelected(null)} onResolve={() => {
      if (!selected) return;
      try { resolvePlannerInquiry(selected.id); setSelected(null); setNotice("Inquiry closed."); } catch { setError("This inquiry couldn’t be updated. Please try again."); }
    }} />
  </>;
}
