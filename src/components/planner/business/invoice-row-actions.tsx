"use client";
import { useState } from "react";
import { CheckCircle2, Copy, Download, Eye, History, ReceiptText } from "@/components/ui/icons";
import { ActionMenu } from "@/components/ui/action-menu";
import { Button } from "@/components/ui/button";
import type { PlannerEvent } from "@/lib/planner-events";
import { invoicePaid, invoicePayments, invoiceRecipient, type PlannerInvoice } from "@/lib/planner-invoices";
import { budgetToday, formatBudgetMoney } from "@/lib/planner-budget";
import { usePlannerProfile } from "@/lib/planner-business";
import { printInvoiceDocument } from "@/lib/invoice-document";
import { PlannerInvoiceDialog } from "./invoice-dialog";
import { ServiceDialog } from "../guest-services/service-ui";
export function InvoiceRowActions({ event, invoice, onView }: { event?: PlannerEvent; invoice: PlannerInvoice; onView: () => void }) {
  const profile = usePlannerProfile();
  const [action, setAction] = useState<"payment" | "paid" | "revise" | "duplicate" | "receipt" | null>(null), [error, setError] = useState("");
  const paid = invoicePaid(event, invoice), balance = Math.max(0, invoice.amount - paid);
  const payments = invoicePayments(event, invoice);
  function download(receipt = false) { try { printInvoiceDocument(event, invoice, profile.brand, receipt, profile.accounts); setError(""); } catch (problem) { setError(problem instanceof Error ? problem.message : "Could not open the PDF preview."); } }
  return <><div className="flex items-center justify-end gap-2 whitespace-nowrap"><Button size="sm" variant="outline" leadingIcon={<CheckCircle2 className="size-4" />} disabled={!balance} onClick={() => setAction("payment")}>Record payment</Button><Button size="sm" variant="outline" leadingIcon={<Eye className="size-4" />} onClick={onView}>View</Button><ActionMenu label={`More actions for ${invoice.number}`} contentClassName="w-64" items={[
    { label: "Mark as paid", icon: <CheckCircle2 />, disabled: !balance, onSelect: () => setAction("paid") },
    { label: "Create updated version", icon: <History />, onSelect: () => setAction("revise") },
    { label: "Generate receipt", icon: <ReceiptText />, disabled: paid <= 0, onSelect: () => setAction("receipt") },
    { label: "Download PDF", icon: <Download />, onSelect: () => download() },
    { label: "Duplicate", icon: <Copy />, onSelect: () => setAction("duplicate") },
  ]} /></div>{error && <p role="alert" className="mt-2 max-w-72 whitespace-normal text-[11px] text-error">{error}</p>}{action && action !== "receipt" && <PlannerInvoiceDialog key={action} event={event} initial={invoice} initialAction={action} onClose={() => setAction(null)} />}{action === "receipt" && <ServiceDialog title="Payment receipt" description={`${invoice.number} · ${invoiceRecipient(event, invoice).name || event?.name || "Client"}`} onClose={() => setAction(null)}><section className="rounded-xl border border-[#e6e1d6] bg-[#fcfaf4] p-5"><p className="text-sm font-semibold">{profile.brand}</p><p className="mt-4 text-[10px] uppercase tracking-widest text-[#9c7b40]">Total received</p><p className="mt-1 text-2xl font-semibold">{formatBudgetMoney(paid, invoice.currency)}</p><p className="mt-2 text-xs text-text-secondary">{event?.name}</p><dl className="mt-4 space-y-3 border-t border-[#e6e1d6] pt-4 text-xs">{payments.map(payment => <div key={payment.id} className="flex items-start justify-between gap-3"><dt><span>{payment.date}</span><span className="mt-1 block text-[10px] text-text-tertiary">{payment.reference || "Planning-fee payment"}</span></dt><dd className="font-semibold tabular-nums">{formatBudgetMoney(payment.amount, invoice.currency)}</dd></div>)}</dl><p className="mt-4 border-t border-[#e6e1d6] pt-3 text-xs text-text-secondary">Balance left <strong className="float-right text-text-primary">{formatBudgetMoney(balance, invoice.currency)}</strong></p></section><p className="mt-3 text-[11px] leading-5 text-text-tertiary">Receipt prepared {budgetToday()}. Choose Save as PDF in the print window.</p><Button className="mt-4" size="sm" leadingIcon={<Download className="size-4" />} onClick={() => download(true)}>Download receipt</Button>{error && <p className="mt-3 text-xs text-error" role="alert">{error}</p>}</ServiceDialog>}</>;
}
