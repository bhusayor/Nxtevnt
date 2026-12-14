"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ArrowLeft, ArrowRight, CheckCircle2, Clock3, CreditCard, Plus, ShieldCheck, Ticket, Wallet } from "@/components/ui/icons";
import { Button, buttonVariants } from "@/components/ui/button";
import { BusinessBadge, BusinessHeader, BusinessTabs, businessPanel } from "./business/business-ui";
import { CreditPackPicker } from "./credit-pack-picker";
import { CreditHistory, type CreditHistoryView, creditDate, creditUsageLabel } from "./credit-history";
import { OverviewMetricCard } from "./overview-metric-card";
import { formatBudgetMoney } from "@/lib/planner-budget";
import { completeDemoCreditPurchase, creditAmount, creditPacks, useCreditBalance, useCreditWallet, useLastExpiredCreditTime, type CreditPackId, type CreditPurchase } from "@/lib/planner-credits";
import { useBusinessViewer } from "@/lib/planner-business-workspace";
import { cn } from "@/lib/utils/cn";

type PageView = "overview" | "buy" | "history";
type Checkout = { reference: string; packId: CreditPackId; purchase?: CreditPurchase };
const views = [
  { value: "overview", label: "Overview" },
  { value: "buy", label: "Buy credits" },
  { value: "history", label: "History" },
];
const walletOrigin = "/planner/settings?tab=wallet";
const planOrigin = "/planner/settings?tab=plan";
const naira = (amount: number) => formatBudgetMoney(amount, "NGN");

export function CreditsPage({ returnTo, embedded = false }: { returnTo?: string; embedded?: boolean }) {
  const search = useSearchParams();
  const key = embedded ? "view" : "tab";
  const selection = search.get(key);
  const view: PageView = selection === "buy" || selection === "history" ? selection : "overview";
  const historyView: CreditHistoryView = search.get("activity") === "purchases" ? "purchases" : "events";
  const balance = useCreditBalance();
  const wallet = useCreditWallet();
  const lastExpiry = useLastExpiredCreditTime();
  const viewer = useBusinessViewer();
  const [selectedPackId, selectPack] = useState<CreditPackId>("growth");
  const [checkout, setCheckout] = useState<Checkout | null>(null);
  const [error, setError] = useState("");
  const confirming = useRef(false);

  const returnQuery = new URLSearchParams(returnTo?.split("?")[1]);
  const action = returnQuery.get("action");
  const returnLabel = returnTo?.startsWith("/planner/create-event") ? "Back to your event draft"
    : action === "convert" ? "Back to lead conversion"
      : action === "compose-message" ? "Back to your message"
        : action === "upgrade" ? "Back to Premium upgrade"
          : returnQuery.get("tab") === "messages" ? "Back to messages"
            : returnTo ? "Back to your event" : "Back to Settings";

  function changeView(next: PageView, history: CreditHistoryView = "events") {
    const url = new URL(window.location.href);
    if (next === "overview") url.searchParams.delete(key);
    else url.searchParams.set(key, next);
    if (next === "history" && history === "purchases") url.searchParams.set("activity", history);
    else url.searchParams.delete("activity");
    if (url.href !== window.location.href) window.history.pushState(null, "", url);
    setCheckout(null);
    setError("");
  }

  function completePayment() {
    if (!checkout || checkout.purchase || confirming.current) return;
    confirming.current = true;
    setError("");
    try {
      const purchase = completeDemoCreditPurchase(checkout.packId, checkout.reference);
      setCheckout({ ...checkout, purchase });
    } catch {
      setError("This purchase couldn’t be saved. Try again.");
      confirming.current = false;
    }
  }

  const heading = embedded ? <h2 className="text-xl font-semibold tracking-tight">Credit wallet</h2>
    : <BusinessHeader title="Your credits" description="Buy credits and see when they were added or used." action={<Link href={returnTo ?? walletOrigin} className="inline-flex min-h-10 items-center gap-2 text-sm font-semibold text-brand-primary hover:underline"><ArrowLeft className="size-4" aria-hidden="true" />{returnLabel}</Link>} />;

  if (viewer !== "owner") return <div className="mx-auto max-w-5xl space-y-5">
    <BusinessHeader title="Credit wallet" description="Your business owner manages credit purchases and history." />
    {returnTo && <Link href={returnTo} className={buttonVariants({ variant: "outline" })}>{returnLabel}</Link>}
  </div>;

  const nextExpiry = wallet.purchases
    .filter(purchase => purchase.remaining > 0 && Date.parse(purchase.expiresAt) > lastExpiry)
    .sort((first, second) => Date.parse(first.expiresAt) - Date.parse(second.expiresAt))[0];
  const recentActivity = [
    ...wallet.purchases.map(purchase => ({ id: purchase.id, title: purchase.packName, date: purchase.purchasedAt, amount: `+${creditAmount(purchase.count)}`, purchase: true, label: "Purchase" })),
    ...wallet.usages.map(usage => ({ id: usage.id, title: usage.eventName, date: usage.usedAt, amount: `−${creditAmount(usage.count ?? 1)}`, purchase: false, label: creditUsageLabel(usage.kind) })),
  ].sort((first, second) => Date.parse(second.date) - Date.parse(first.date)).slice(0, 4);
  const checkoutPack = checkout && creditPacks.find(pack => pack.id === checkout.packId);

  return <section className="mx-auto w-full max-w-[1240px] space-y-5 pb-6" aria-label="Credit wallet">
    {heading}
    {embedded && <p className="text-sm text-text-secondary">Buy credits and see when they were added or used.</p>}
    <BusinessTabs value={view} items={views} label="Credit sections" onChange={value => changeView(value as PageView)} />

    {view === "overview" && <div role="tabpanel" aria-label="Credit overview" className="space-y-5">
      <section className="flex flex-wrap items-center justify-between gap-5 rounded-2xl bg-[#244e3c] p-6 text-white sm:p-8">
        <div><p className="flex items-center gap-2 text-sm font-medium text-white/85"><Wallet className="size-5" aria-hidden="true" /> Available to use</p><p className="mt-2 text-4xl font-semibold tracking-tight">{creditAmount(balance)}</p></div>
        <Button type="button" variant="secondary" onClick={() => changeView("buy")} leadingIcon={<Plus className="size-4" aria-hidden="true" />}>Buy credits</Button>
      </section>
      <div className="grid gap-4 sm:grid-cols-3">
        <OverviewMetricCard icon={CreditCard} label="Credits purchased" value={wallet.purchases.reduce((total, purchase) => total + purchase.count, 0)} detail="Across all credit packs" tone="amber" />
        <OverviewMetricCard icon={Ticket} label="Credits used" value={Number(wallet.usages.reduce((total, usage) => total + (usage.count ?? 1), 0).toFixed(2))} detail="Events, upgrades and messages" tone="blue" />
        <section className={cn(businessPanel, "p-5")}>
          <div className="flex justify-between gap-2"><h3 className="text-xs font-medium text-text-secondary">Next credit expiry</h3><Clock3 className="size-5 text-brand-primary" aria-hidden="true" /></div>
          <p className="mt-3 text-lg font-semibold">{nextExpiry ? creditDate(nextExpiry.expiresAt) : "—"}</p>
          <p className="mt-1 text-xs text-text-secondary">{nextExpiry ? `${creditAmount(nextExpiry.remaining)} in ${nextExpiry.packName}` : "No unused purchased credits with an upcoming expiry."}</p>
        </section>
      </div>
      <section className={cn(businessPanel, "p-5 sm:p-6")}>
        <div className="flex flex-wrap items-center justify-between gap-3"><h3 className="text-base font-semibold">Recent activity</h3><button type="button" onClick={() => changeView("history")} className="inline-flex items-center gap-2 text-sm font-semibold text-brand-primary hover:underline">View history <ArrowRight className="size-4" aria-hidden="true" /></button></div>
        {recentActivity.length ? <ul className="mt-3 divide-y divide-border-subtle">{recentActivity.map(item => <li key={item.id} className="flex flex-wrap items-center gap-3 py-3">
          <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-brand-secondary text-brand-primary">{item.purchase ? <CreditCard className="size-4" aria-hidden="true" /> : <Ticket className="size-4" aria-hidden="true" />}</span>
          <div className="min-w-0 flex-[1_1_9rem]"><p className="break-words text-sm font-semibold">{item.title}</p><p className="mt-1 text-xs text-text-secondary">{item.label} · {creditDate(item.date)}</p></div><span className="text-sm font-semibold tabular-nums">{item.amount}</span>
        </li>)}</ul> : <p className="mt-4 rounded-xl bg-background-subtle p-4 text-sm text-text-secondary">Your purchases and usage will appear here.</p>}
      </section>
      <Link href={planOrigin} className="inline-flex items-center gap-2 text-sm font-semibold text-brand-primary hover:underline">See what credits cover <ArrowRight className="size-4" aria-hidden="true" /></Link>
    </div>}

    {view === "history" && <CreditHistory wallet={wallet} balance={balance} lastExpiry={lastExpiry} active={historyView} onChange={value => changeView("history", value)} onBuy={() => changeView("buy")} />}

    {view === "buy" && <div role="tabpanel" aria-label="Buy credits">
      {!checkout || !checkoutPack ? <CreditPackPicker balance={balance} selectedPackId={selectedPackId} onSelect={selectPack} onContinue={() => {
        confirming.current = false;
        setCheckout({ packId: selectedPackId, reference: crypto.randomUUID() });
      }} /> : checkout.purchase ? <section className={cn(businessPanel, "mx-auto max-w-xl p-6 text-center sm:p-8")}>
        <CheckCircle2 className="mx-auto size-9 text-brand-primary" aria-hidden="true" />
        <h3 className="mt-3 text-2xl font-semibold">Your credits are ready</h3>
        <p className="mt-2 text-sm text-text-secondary">{creditAmount(checkout.purchase.count)} added. You now have <strong className="font-semibold text-text-primary">{creditAmount(balance)}</strong>.</p>
        <p className="mt-3 text-sm text-text-secondary">{checkout.purchase.packName} · {checkout.purchase.reference}</p>
        <div className="mt-5 flex flex-wrap justify-center gap-2"><Button variant="outline" onClick={() => changeView("history", "purchases")}>View purchase history</Button>{returnTo ? <Link href={returnTo} className={buttonVariants()}>{returnLabel}</Link> : <Button onClick={() => changeView("overview")}>Back to wallet</Button>}</div>
      </section> : <section className={cn(businessPanel, "mx-auto max-w-lg p-6 sm:p-8")}>
        <button type="button" onClick={() => setCheckout(null)} className="inline-flex items-center gap-2 text-sm font-semibold text-brand-primary hover:underline"><ArrowLeft className="size-4" aria-hidden="true" /> Change pack</button>
        <div className="mt-5 flex flex-wrap items-center justify-between gap-3"><h3 className="text-xl font-semibold">Review credit purchase</h3><BusinessBadge tone="gold">Test checkout</BusinessBadge></div>
        <dl className="mt-4 space-y-3 rounded-xl bg-background-subtle p-4 text-sm">
          <div className="flex justify-between gap-3"><dt>{checkoutPack.name}</dt><dd>{creditAmount(checkoutPack.count)}</dd></div>
          <div className="flex justify-between gap-3 border-t border-border-subtle pt-3 font-semibold"><dt>Amount due</dt><dd>{naira(checkoutPack.price)}</dd></div>
        </dl>
        <p className="mt-4 flex gap-2 text-sm text-text-secondary"><ShieldCheck className="size-5 shrink-0 text-brand-primary" aria-hidden="true" />Complete a test payment to add credits to your wallet.</p>
        {error && <p role="alert" className="mt-3 text-sm text-error">{error}</p>}
        <Button type="button" fullWidth className="mt-5" onClick={completePayment}>Complete test payment</Button>
      </section>}
    </div>}
  </section>;
}
