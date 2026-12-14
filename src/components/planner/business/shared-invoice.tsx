"use client";

import { useBrowserReady, usePlannerEvents } from "@/lib/planner-events";
import { useStandaloneInvoices } from "@/lib/planner-invoices";
import { usePlannerProfile } from "@/lib/planner-business";
import { InvoicePaper } from "./invoice-paper";

export function SharedInvoice({ token }: { token: string }) {
  const ready = useBrowserReady(), events = usePlannerEvents(), standalone = useStandaloneInvoices(), profile = usePlannerProfile();
  const event = events.find(row => row.plannerInvoices?.some(invoice => invoice.sharedToken === token));
  const invoice = event?.plannerInvoices?.find(row => row.sharedToken === token) ?? standalone.find(row => row.sharedToken === token);
  if (!ready) return <main aria-label="Loading invoice" className="mx-auto mt-20 h-80 max-w-xl animate-pulse rounded-2xl bg-white" />;
  if (!invoice) return <main className="p-10 text-center text-sm">This invoice link is not available.</main>;
  return <main className="min-h-dvh bg-[#f1f4ec] px-4 py-8 sm:py-12"><div className="mx-auto max-w-2xl"><InvoicePaper event={event} invoice={invoice} brand={profile.brand} accounts={profile.accounts} /></div></main>;
}
