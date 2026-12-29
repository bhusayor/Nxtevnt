"use client";
import { useRef, useState } from "react";
import { Download, Mail, Phone } from "@/components/ui/icons";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { accessName } from "@/lib/event-access";
import { getBudgetAttachment } from "@/lib/budget-attachments";
import { formatShortEventDate } from "@/lib/planner-events";
import { formatBudgetMoney } from "@/lib/planner-budget";
import { changeServiceRequest, recordServicePayment, servicePaid, serviceStatuses, serviceStatusLabel, type GuestServiceRequest, type ServiceActor } from "@/lib/guest-services";
import type { PlannerEvent } from "@/lib/planner-events";
import { ServiceDialog, ServiceStatus } from "./service-ui";
import type { ServiceSave } from "./service-option-dialog";
export function ServiceRequestDetails({event,request,actor,save,onClose,readOnly=false}: {event:PlannerEvent;request:GuestServiceRequest;actor:ServiceActor;save:ServiceSave;onClose:()=>void;readOnly?:boolean}) {
  const [amount,setAmount]=useState(""),[date,setDate]=useState(new Date().toISOString().slice(0,10)),[reference,setReference]=useState(""),[error,setError]=useState("");const paymentId=useRef<string|null>(null);
  async function openProof() {
    if (!request.proof) return;
    try {
      const blob = await getBudgetAttachment(request.proof.id);
      if (!blob) throw Error("This receipt isn’t available in this browser.");
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = request.proof.name;
      link.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 1500);
    } catch (problem) { setError(problem instanceof Error ? problem.message : "Could not open the receipt."); }
  }
  const paid=servicePaid(request), balance=Math.max(0,request.unitPrice*request.quantity-paid);
  return <ServiceDialog title={request.name} description={`${request.optionTitle}${request.roomTypeName?` · ${request.roomTypeName}`:""}`} onClose={onClose}><div className="space-y-5"><div className="flex flex-wrap items-center justify-between gap-3"><ServiceStatus status={request.status}/><span className="text-sm text-text-tertiary">Received {new Date(request.receivedAt).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: event.timeZone || "Africa/Lagos" })}</span></div><div className="flex flex-wrap gap-3">{request.phone&&<a href={`tel:${request.phone.replace(/[^\d+]/g,"")}`} className="inline-flex items-center gap-2 text-sm font-medium text-brand-primary"><Phone className="size-4"/>{request.phone}</a>}{request.email&&<a href={`mailto:${request.email}`} className="inline-flex items-center gap-2 break-all text-sm font-medium text-brand-primary"><Mail className="size-4"/>{request.email}</a>}</div><dl className="grid gap-3 rounded-xl bg-[#f6f9f6] p-4 text-sm sm:grid-cols-2"><div><dt className="text-sm text-text-tertiary">Quantity</dt><dd className="mt-1 font-semibold">{request.quantity}{request.roomTypeName?` ${request.roomTypeName}`:""}</dd></div>{request.kind!=="aso-ebi"&&<div><dt className="text-sm text-text-tertiary">{request.kind==="accommodation"?"Stay dates":"Travel dates"}</dt><dd className="mt-1">{[request.arrival,request.departure].filter(Boolean).map(formatShortEventDate).join(" to ")||"Dates to be confirmed"}</dd></div>}</dl>{request.note&&<p className="whitespace-pre-line text-sm leading-6 text-text-secondary">{request.note}</p>}
    {request.source && <p className="text-sm text-text-secondary">Logged from {request.source}{request.guestCount ? ` · ${request.guestCount} ${request.guestCount===1?"guest":"guests"}` : ""}</p>}
    {request.proof && <Button size="sm" variant="outline" leadingIcon={<Download className="size-4" />} onClick={() => void openProof()}>Download proof of payment</Button>}
    {!readOnly && <Select label="Request status" value={request.status} disabled={Boolean(event.cancelledAt)||request.status==="Cancelled"} onValueChange={status=>{try{changeServiceRequest(event,request.id,status,actor);if(save(current=>changeServiceRequest(current,request.id,status,actor)))setError("");else setError("Could not save the status. Try again.");}catch(problem){setError(problem instanceof Error?problem.message:"Check the request.");}}} options={serviceStatuses[request.kind].map(value=>({value,label:serviceStatusLabel(value)}))}/>}
    {request.kind!=="accommodation"&&<><div className="grid grid-cols-3 gap-3 rounded-xl border border-border-subtle p-4 text-sm"><div><p className="text-text-tertiary">Order value</p><p className="mt-1 font-semibold">{formatBudgetMoney(request.unitPrice*request.quantity,request.currency)}</p></div><div><p className="text-text-tertiary">Collected</p><p className="mt-1 font-semibold text-brand-primary">{formatBudgetMoney(paid,request.currency)}</p></div><div><p className="text-text-tertiary">Balance</p><p className="mt-1 font-semibold">{formatBudgetMoney(balance,request.currency)}</p></div></div>{request.payments.length>0&&<div className="space-y-2">{request.payments.map(payment=><div key={payment.id} className="flex justify-between gap-3 text-sm text-text-secondary"><span>{formatShortEventDate(payment.receivedOn)} · {payment.reference||"Payment recorded"}</span><strong>{formatBudgetMoney(payment.amount,request.currency)}</strong></div>)}</div>}{!readOnly&&balance>0&&request.status!=="Cancelled"&&!event.cancelledAt&&<form className="space-y-3 rounded-xl border border-border-subtle p-4" onSubmit={e=>{e.preventDefault();try { paymentId.current ||= crypto.randomUUID();const payment={id:paymentId.current,amount:Number(amount),receivedOn:date,reference};recordServicePayment(event,request.id,payment,actor);if(save(current=>recordServicePayment(current,request.id,payment,actor))){setAmount("");setReference("");paymentId.current=null;setError("");}else setError("Payment could not be recorded. Your entries are still here."); }catch(problem){setError(problem instanceof Error?problem.message:"Check the payment.");}}}><h3 className="text-sm font-semibold">Record payment</h3><p className="text-sm leading-5 text-text-secondary">Record a payment already received. This does not charge the guest or send money.</p><Input label="Amount received" required type="number" min="0.01" max={balance} step="0.01" value={amount} onChange={e=>setAmount(e.target.value)}/><Input label="Received on" required type="date" max={new Date().toISOString().slice(0,10)} value={date} onChange={e=>setDate(e.target.value)}/><Input label="Payment reference" optional value={reference} onChange={e=>setReference(e.target.value)}/><Button size="sm" type="submit">Record payment</Button></form>}</>}
    <p className="text-sm text-text-tertiary">Last updated by {request.updatedBy === "guest" ? "Guest" : accessName(event, request.updatedBy)} · {new Date(request.updatedAt).toLocaleString("en-GB")}</p>{error&&<p role="alert" className="rounded-lg bg-error-soft p-3 text-sm text-error">{error}</p>}<Button variant="outline" onClick={onClose}>Close</Button>
  </div></ServiceDialog>;
}
