"use client";

import { useState } from "react";
import Link from "next/link";
import { Bell, BriefcaseBusiness, Heart, CalendarDays, ChevronLeft, ChevronRight, UsersRound } from "@/components/ui/icons";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { budgetToday, formatBudgetMoney } from "@/lib/planner-budget";
import { formatShortEventDate } from "@/lib/planner-events";
import { type EarningsBalanceRow, type EarningsBasis, type EarningsReceipt, type EarningsType, type plannerRevenue } from "@/lib/planner-earnings";
import { reminderDue, type InvoiceReminder } from "@/lib/invoice-reminders";
import { roundInvoiceMoney } from "@/lib/invoice-totals";
import { overviewEventTypes } from "@/lib/overview-event-types";
import { cn } from "@/lib/utils/cn";
import { businessPanel } from "./business-ui";
import { earningsMonthTitle, EarningsMonthChart, type EarningsBar } from "./earnings-month-chart";
import { InvoiceReminderDialog } from "./invoice-reminder-dialog";

const typeInfo = {
  Wedding: { Icon: Heart, tile: "bg-[#e8f3ed] text-[#2e654e]" },
  Corporate: { Icon: BriefcaseBusiness, tile: "bg-[#ebf1f7] text-[#345f80]" },
  Party: { Icon: UsersRound, tile: "bg-[#f8efdc] text-[#785213]" },
  Other: { Icon: CalendarDays, tile: "bg-[#f0f1f3] text-[#4f5865]" },
};
const formatShare = new Intl.NumberFormat("en-NG", { style: "percent", maximumFractionDigits: 1 });
const receiptMonth = (date: string) => Number(date.slice(5, 7)) - 1;

type MonthType = EarningsBar & { label: EarningsType };

function MonthlyEarningsDetails({ total, code, types, receipts, split, showCurrency }: {
  total: number; code: string; types: MonthType[]; receipts: EarningsReceipt[]; split: boolean; showCurrency: boolean;
}) {
  const showShares = total > 0 && types.every(type => type.amount >= 0);
  const totalLabel = receipts.some(row => row.payment.amount < 0) ? "Net received" : "Total received";
  return <div className="rounded-xl border border-border-subtle bg-white p-3.5 sm:p-4">
    <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
      <h4 className="text-sm font-medium text-text-secondary">{showCurrency ? `${totalLabel} · ${code}` : totalLabel}</h4>
      <strong className="text-xl font-semibold tracking-tight tabular-nums">{formatBudgetMoney(total, code)}</strong>
    </div>
    {split && receipts.length > 0 && <ul aria-label="Earnings by event type" className="mt-3 grid grid-cols-[repeat(auto-fit,minmax(min(100%,9rem),1fr))] gap-2.5">
      {types.map(({ label, amount, color }) => {
        const { Icon, tile } = typeInfo[label];
        const share = showShares ? amount / total : 0;
        return <li key={label} className="min-w-0 rounded-lg border border-border-subtle p-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className={cn("grid size-7 shrink-0 place-items-center rounded-md", tile)}><Icon className="size-4" aria-hidden="true" /></span>
            <span className="text-xs font-semibold">{label}</span>
          </div>
          <div className="mt-2 flex flex-wrap items-baseline justify-between gap-x-2 gap-y-1">
            <strong className="text-sm tabular-nums">{formatBudgetMoney(amount, code)}</strong>
            {showShares && <span className="text-xs tabular-nums text-text-secondary">{share > 0 && share < 0.001 ? "<0.1%" : formatShare.format(share)}</span>}
          </div>
          {showShares && <div className="mt-2 h-1 overflow-hidden rounded-full bg-background-subtle" aria-hidden="true"><div className="h-full rounded-full" style={{ width: `${share * 100}%`, backgroundColor: color }} /></div>}
        </li>;
      })}
    </ul>}
    {receipts.length ? <details className="mt-3 border-t border-border-subtle pt-2">
      <summary className="cursor-pointer rounded-md py-1.5 text-xs font-semibold text-brand-primary focus-visible:outline-2 focus-visible:outline-brand-primary">{receipts.length} {receipts.length === 1 ? "payment entry" : "payment entries"}</summary>
      <ul className="divide-y divide-border-subtle">{receipts.map(row => <li key={row.key} className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-xs">
        <div><p className="font-medium">{row.title}</p><p className="mt-0.5 text-text-secondary">{[row.client, split && row.type, `${row.payment.amount < 0 ? "Adjusted" : "Paid"} ${formatShortEventDate(row.payment.date)}`].filter(Boolean).join(" · ")}</p></div>
        <p className="font-semibold tabular-nums">{formatBudgetMoney(row.payment.amount, code)}</p>
      </li>)}</ul>
    </details> : <p className="mt-2 text-sm text-text-secondary">No payments in this month.</p>}
  </div>;
}

export function InvoiceEarnings({ year, currency, basis, onBasis, revenue, balances, reminders }: {
  year: string; currency: string; basis: EarningsBasis; onBasis: (basis: EarningsBasis) => void; revenue: ReturnType<typeof plannerRevenue>; balances: EarningsBalanceRow[]; reminders: Record<string, InvoiceReminder>;
}) {
  const [month, setMonth] = useState(() => Number(budgetToday().slice(5, 7)) - 1);
  const [split, setSplit] = useState(false);
  const [selected, setSelected] = useState<string>();
  const picked = balances.find(row => row.id === selected);
  const monthTitle = earningsMonthTitle(year, month);
  const codes = Object.keys(revenue.months);
  if (!codes.length) codes.push(currency === "all" ? "NGN" : currency);
  const visible = codes.map(code => {
    const amounts = Array.from({ length: 12 }, () => new Map<EarningsType, number>());
    const selectedReceipts: EarningsReceipt[] = [];
    for (const row of revenue.receipts) {
      if (row.currency !== code) continue;
      const index = receiptMonth(row.date), types = amounts[index];
      types.set(row.type, roundInvoiceMoney((types.get(row.type) ?? 0) + row.payment.amount));
      if (index === month) selectedReceipts.push(row);
    }
    const months = amounts.map((types, index) => ({
      total: revenue.months[code]?.[index] ?? 0,
      types: overviewEventTypes.map(({ label, color }) => ({ label, color, amount: types.get(label) ?? 0 })),
    }));
    return { code, months, selectedReceipts: selectedReceipts.sort((a, b) => b.payment.date.localeCompare(a.payment.date)) };
  });

  return <div className="space-y-5">
    <section className={cn(businessPanel, "p-4 sm:p-5")}>
      <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-4">
        <div><h2 className="text-base font-semibold">Money received, month by month</h2><p className="mt-1 text-xs text-text-secondary">{basis === "paid" ? "Shown by the month payment was received." : "Shown by the month the event takes place. Unlinked payments appear in Date paid."}</p></div>
        <div className="flex flex-wrap items-center gap-4">
          <div className="flex gap-1 rounded-lg bg-background-subtle p-1" role="group" aria-label="Group earnings by">
            <Button size="sm" type="button" variant={basis === "paid" ? "soft" : "ghost"} aria-pressed={basis === "paid"} onClick={() => onBasis("paid")}>Date paid</Button>
            <Button size="sm" type="button" variant={basis === "event" ? "soft" : "ghost"} aria-pressed={basis === "event"} onClick={() => onBasis("event")}>Event date</Button>
          </div>
          <Switch label="Split by event type" checked={split} onCheckedChange={setSplit} />
        </div>
      </div>
      {split && <ul aria-label="Event type legend" className="mt-4 flex flex-wrap gap-x-4 gap-y-2 text-xs font-medium text-text-secondary">
        {overviewEventTypes.map(({ label, color }) => <li key={label} className="flex items-center gap-1.5"><span aria-hidden="true" className="size-2.5 rounded-full" style={{ backgroundColor: color }} />{label}</li>)}
      </ul>}
      {visible.map(({ code, months }) => <div key={code} className="mt-4">
        <h3 className="text-xs font-semibold text-brand-primary">{code}</h3>
        <EarningsMonthChart code={code} year={year} months={months} month={month} onMonth={setMonth} split={split} />
      </div>)}
      <section className="mt-3 space-y-3 rounded-xl bg-[#f5f8f5] p-3 sm:p-4" aria-label="Selected month breakdown">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 aria-live="polite" className="text-sm font-semibold sm:text-base">{monthTitle} breakdown</h3>
          <div className="flex items-center gap-1.5">
            <Button type="button" size="sm" variant="outline" className="w-9 px-0" aria-label="Previous month" disabled={month === 0} onClick={() => setMonth(month - 1)}><ChevronLeft className="size-4" aria-hidden="true" /></Button>
            <Button type="button" size="sm" variant="outline" className="w-9 px-0" aria-label="Next month" disabled={month === 11} onClick={() => setMonth(month + 1)}><ChevronRight className="size-4" aria-hidden="true" /></Button>
          </div>
        </div>
        {visible.map(({ code, months, selectedReceipts }) => <MonthlyEarningsDetails key={`${code}-${month}`} code={code} total={months[month].total} types={months[month].types} receipts={selectedReceipts} split={split} showCurrency={visible.length > 1} />)}
      </section>
    </section>
    <section className={cn(businessPanel, "overflow-x-auto")} aria-label="Client balances"><table className="w-full min-w-[740px] text-left text-xs">
      <caption className="px-4 py-3 text-left text-sm font-semibold">Client balances</caption>
      <thead className="bg-[#f6f8f5] text-text-tertiary"><tr>{["Client / event", "Fee / invoice total", "Received", "Balance", "Next due", "Actions"].map(label => <th key={label} scope="col" className="px-4 py-3 font-medium">{label}</th>)}</tr></thead>
      <tbody className="divide-y divide-border-subtle">{balances.map(row => {
        const reminder = reminders[row.id], due = reminderDue(row, reminder?.dueOn)[0]?.dueOn;
        return <tr key={row.id}><td className="p-4">{row.event ? <Link href={`/planner/events/${row.event.id}`} className="font-semibold text-brand-primary">{row.title}</Link> : <p className="font-semibold">{row.title}</p>}<p className="mt-1 text-[11px] text-text-tertiary">{row.client.name}{row.invoice ? ` · ${row.invoice.number}` : ""}</p></td>
          {[row.agreed, row.received, row.balance].map((amount, i) => <td key={i} className="whitespace-nowrap px-4 py-3 tabular-nums">{formatBudgetMoney(amount, row.currency)}</td>)}
          <td className="whitespace-nowrap px-4 py-3 text-text-secondary">{row.balance > 0 ? due ? <time dateTime={due}>{formatShortEventDate(due)}</time> : "No due date" : "—"}</td>
          <td className="px-4 py-3">{row.balance > 0 && <><Button type="button" size="sm" variant="outline" leadingIcon={<Bell className="size-3.5" />} onClick={() => setSelected(row.id)}>Send reminder</Button>{reminder?.enabled && <p className="mt-1 text-[10px] font-medium text-brand-primary">Automatic reminders on</p>}</>}</td>
        </tr>;
      })}{!balances.length && <tr><td colSpan={6} className="p-5 text-text-secondary">No fees or invoices for this currency.</td></tr>}</tbody>
    </table></section>
    {picked && <InvoiceReminderDialog key={picked.id} row={picked} initial={reminders[picked.id]} close={() => setSelected(undefined)} />}
  </div>;
}
