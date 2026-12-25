"use client";

import { useState } from "react";
import { ClipboardList, FileText, Wallet } from "@/components/ui/icons";
import { BudgetWorkspace } from "./budget-workspace";
import { EventQuotesWorkspace } from "./event-quotes-workspace";
import { ProposalWorkspace } from "./proposal-workspace";
import type { PlannerEvent } from "@/lib/planner-events";
import { budgetContext, useBudgetStore } from "@/lib/planner-budget";
import { cn } from "@/lib/utils/cn";

const budgetTabs = [
  { id: "budget", label: "Budget", icon: Wallet },
  { id: "proposals", label: "Proposals", icon: FileText },
  { id: "quotes", label: "Quotes", icon: ClipboardList },
] as const;

export function EventBudgetProposals({ event, initialTab = "budget", initialQuoteId }: { event: PlannerEvent; initialTab?: string; initialQuoteId?: string }) {
  const firstTab = initialTab === "quotes" ? "quotes" : initialTab === "proposals" || initialTab === "proposal" ? "proposals" : "budget";
  const [tab, setTab] = useState<typeof budgetTabs[number]["id"]>(firstTab);
  const [linkedQuote, setLinkedQuote] = useState(initialQuoteId);
  const store = useBudgetStore();
  const navigation = <div role="tablist" aria-label="Event budget workspace" className="inline-flex max-w-full flex-wrap rounded-xl border border-border-subtle bg-white p-1">
    {budgetTabs.map(entry => <button key={entry.id} type="button" role="tab" id={`budget-${entry.id}-tab`} aria-controls={`budget-${entry.id}-panel`} aria-selected={tab === entry.id} onClick={() => {
      if (entry.id !== tab) setLinkedQuote(undefined);
      setTab(entry.id);
    }} className={cn("inline-flex min-h-9 items-center gap-1.5 rounded-lg px-3 text-sm font-semibold sm:gap-2 sm:px-4", tab === entry.id ? "bg-[#eaf3ed] text-brand-primary" : "text-text-secondary hover:text-text-primary")}>
      <entry.icon className="size-4 shrink-0" aria-hidden="true" />{entry.label}
    </button>)}
  </div>;
  if (tab === "budget") return <BudgetWorkspace fixedEventId={event.id} embedded navigation={navigation} view="overview" initialTab={initialTab} />;
  return <div className="space-y-5">{navigation}
    <div role="tabpanel" id={`budget-${tab}-panel`} aria-labelledby={`budget-${tab}-tab`}>
      {tab === "quotes" ? <EventQuotesWorkspace event={event} {...budgetContext([event], store, event.id, event.currency || "NGN")} initialQuoteId={linkedQuote} /> :
        <ProposalWorkspace event={event} onOpenBudget={() => setTab("budget")} />}
    </div>
  </div>;
}
