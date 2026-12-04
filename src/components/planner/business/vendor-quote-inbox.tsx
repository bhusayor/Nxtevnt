"use client";

import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { BudgetAmountInput, budgetAmountValue, formatBudgetAmountInput } from "../budget/budget-amount-input";
import { Textarea } from "@/components/ui/textarea";
import { formatBudgetMoney } from "@/lib/planner-budget";
import { formatEventDate } from "@/lib/planner-events";
import { useVendorRequests, replyToVendorRequest } from "@/lib/planner-vendor-requests";
import { usePlannerVendorReplies } from "@/lib/planner-vendor-replies";

export function VendorQuoteInbox() {
  const requests = useVendorRequests();
  const replies = usePlannerVendorReplies();
  const [selected, setSelected] = useState<string | null>(null);
  const [amount, setAmount] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const operation = useRef<string | undefined>(undefined);
  if (!requests.length) return null;
  return <section className="mx-auto mb-6 max-w-5xl space-y-3">
    <h2 className="text-lg font-semibold">Quote requests from planners</h2>
    {[...requests].reverse().map(request => {
      const thread = replies.filter(reply => reply.requestId === request.id);
      const latest = thread.toSorted((a, b) => a.createdAt.localeCompare(b.createdAt)).at(-1);
      const outcome = thread.find(reply => reply.decision)?.decision;
      return <article key={request.id} className="rounded-2xl border border-border-subtle bg-white p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div><h3 className="text-sm font-semibold">{request.vendor}</h3><p className="mt-1 text-xs text-text-secondary">{request.eventName} · {request.eventDate ? formatEventDate(request.eventDate) : "Date to be confirmed"}</p></div>
          <span className="rounded-full bg-[#edf4e7] px-2.5 py-1 text-xs text-brand-primary">{outcome === "accepted" ? "Booked" : outcome === "declined" ? "Declined" : latest ? "Quote submitted" : "New request"}</span>
        </div>
        <p className="mt-3 text-xs font-medium">{request.services.join(" · ")}</p>
        {request.notes && <p className="mt-2 whitespace-pre-wrap text-sm text-text-secondary">{request.notes}</p>}
        {latest?.quotedAmount !== undefined && <p className="mt-2 text-sm font-semibold">Latest quote {formatBudgetMoney(latest.quotedAmount, latest.quotedCurrency ?? request.currency)}</p>}
        {!outcome && <Button type="button" size="sm" variant="outline" className="mt-3" onClick={() => {
          setSelected(selected === request.id ? null : request.id);
          setAmount(latest?.quotedAmount === undefined ? "" : formatBudgetAmountInput(String(latest.quotedAmount)));
          setMessage(""); setError(""); operation.current = undefined;
        }}>{latest ? "Send revised quote" : "Prepare quote"}</Button>}
        {selected === request.id && !outcome && <form className="mt-4 max-w-xl space-y-3 rounded-xl border border-border-subtle bg-[#fafcf7] p-4" onSubmit={event => {
          event.preventDefault();
          try {
            if (latest) operation.current ??= crypto.randomUUID();
            replyToVendorRequest(request.id, budgetAmountValue(amount), message, operation.current);
            setSelected(null); setError("");
          } catch (problem) { setError(problem instanceof Error ? problem.message : "Could not save quote."); }
        }}>
          <BudgetAmountInput label={`Quoted amount (${request.currency})`} required value={amount} onChange={setAmount} />
          <Textarea label={latest ? "What changed?" : "Quote details"} required maxLength={3000} value={message} onChange={e => setMessage(e.target.value)} />
          <p className="text-xs text-text-secondary">In this preview, the reply appears on the planner’s Vendors page and in the event’s Quotes view.</p>
          {error && <p role="alert" className="text-xs text-error">{error}</p>}
          <Button type="submit" size="sm">Save quote response</Button>
        </form>}
      </article>;
    })}
  </section>;
}
