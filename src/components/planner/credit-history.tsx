"use client";

import { useState } from "react";
import { ReceiptText, Ticket } from "@/components/ui/icons";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";
import { formatBudgetMoney } from "@/lib/planner-budget";
import { creditAmount, type CreditUsage, type CreditWallet } from "@/lib/planner-credits";
import { cn } from "@/lib/utils/cn";
import { BusinessBadge, BusinessEmpty, BusinessPagination, BusinessTabs, businessPanel } from "./business/business-ui";

export type CreditHistoryView = "events" | "purchases";
const tabs = [{ value: "events", label: "Credit usage" }, { value: "purchases", label: "Purchases" }];
const usageTypes = [
  { value: "all", label: "All usage" },
  { value: "create", label: "Event created or converted" },
  { value: "upgrade", label: "Premium upgrade" },
  { value: "guest-message", label: "Guest messages" },
];
const dateFormat = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "Africa/Lagos" });
export function creditDate(value: string) {
  const date = new Date(value);
  return Number.isFinite(date.getTime()) ? dateFormat.format(date) : "Date unavailable";
}
export function creditUsageLabel(kind: CreditUsage["kind"]) {
  return usageTypes.find(type => type.value === (kind ?? "create"))?.label ?? "Credit used";
}

export function CreditHistory({ wallet, balance, lastExpiry, active, onChange, onBuy, hideTabs = false }: {
  hideTabs?: boolean;
  wallet: CreditWallet;
  balance: number;
  lastExpiry: number;
  active: CreditHistoryView;
  onChange: (value: CreditHistoryView) => void;
  onBuy: () => void;
}) {
  const [kind, setKind] = useState("all");
  const [page, setPage] = useState(0);
  const usages = wallet.usages.filter(usage => kind === "all" || (usage.kind ?? "create") === kind);
  const entries = active === "events" ? usages : wallet.purchases;
  const size = 10;
  const currentPage = Math.min(page, Math.max(0, Math.ceil(entries.length / size) - 1));
  const range = [currentPage * size, (currentPage + 1) * size] as const;

  return <section role="tabpanel" aria-label="Credit history" className={cn(businessPanel, "min-w-0 p-5 sm:p-6")}>
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div><h3 className="text-lg font-semibold">Credit history</h3><p className="mt-1 text-sm text-text-secondary"><strong className="font-semibold text-text-primary">{creditAmount(balance)}</strong> available</p></div>
      <Button variant="outline" size="sm" onClick={onBuy}>Buy credits</Button>
    </div>
    {!hideTabs && <div className="mt-4"><BusinessTabs value={active} items={tabs} label="Credit activity" onChange={value => { onChange(value as CreditHistoryView); setPage(0); }} /></div>}
    {active === "events" && wallet.usages.length > 0 && <div className="mt-4 w-fit"><Select ariaLabel="Filter credit usage" value={kind} onValueChange={value => { setKind(value); setPage(0); }} options={usageTypes} /></div>}

    {!entries.length ? <div className="mt-4"><BusinessEmpty title={active === "purchases" ? "No credit purchases yet" : kind === "all" ? "No credits used yet" : "No usage matches this filter"} detail={active === "purchases" ? "Your packs, payment references and expiry dates will appear here." : "Creating or converting an event, upgrading to Premium or sending paid messages will add a line here."} /></div>
      : <ul className="mt-3 divide-y divide-border-subtle">
        {active === "events" ? usages.slice(...range).map(usage => <li key={usage.id} className="flex flex-wrap items-center gap-3 py-4">
          <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-[#edf4fb] text-[#42729b]"><Ticket className="size-5" aria-hidden="true" /></span>
          <div className="min-w-0 flex-[1_1_9rem]"><p className="break-words text-sm font-semibold">{usage.eventName}</p><p className="mt-1 text-sm text-text-secondary">{creditUsageLabel(usage.kind)} · {creditDate(usage.usedAt)}</p></div>
          <span className="rounded-full bg-background-subtle px-3 py-1 text-sm font-semibold tabular-nums">−{creditAmount(usage.count ?? 1)}</span>
        </li>) : wallet.purchases.slice(...range).map(purchase => {
          const expired = Date.parse(purchase.expiresAt) <= lastExpiry;
          return <li key={purchase.id} className="flex flex-wrap items-start gap-3 py-4">
            <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-brand-secondary text-brand-primary"><ReceiptText className="size-5" aria-hidden="true" /></span>
            <div className="min-w-0 flex-[1_1_10rem]">
              <p className="flex flex-wrap items-center gap-2 text-sm font-semibold">{purchase.packName} <BusinessBadge tone="green">+{creditAmount(purchase.count)}</BusinessBadge></p>
              <p className="mt-1 break-words text-sm text-text-secondary">{creditDate(purchase.purchasedAt)} · {purchase.reference}</p>
              <p className="mt-1 text-sm text-text-secondary">{expired ? `Expired ${creditDate(purchase.expiresAt)}${purchase.remaining ? ` · ${creditAmount(purchase.remaining)} unused` : ""}` : purchase.remaining ? `${creditAmount(purchase.remaining)} remaining · Expires ${creditDate(purchase.expiresAt)}` : "Fully used"}</p>
            </div>
            <span className="text-sm font-semibold tabular-nums">{formatBudgetMoney(purchase.amount, "NGN")}</span>
          </li>;
        })}
      </ul>}
    <BusinessPagination page={currentPage} count={entries.length} setPage={setPage} size={size} />
  </section>;
}
