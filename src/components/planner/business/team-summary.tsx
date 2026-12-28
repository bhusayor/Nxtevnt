"use client";
import { useState } from "react";
import { CalendarDays, CreditCard, ReceiptText, UsersRound } from "@/components/ui/icons";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { budgetToday, formatBudgetMoney } from "@/lib/planner-budget";
import { formatShortEventDate } from "@/lib/planner-events";
import { usePlannerProfile } from "@/lib/planner-business";
import type { PlannerTeamMember } from "@/lib/planner-team";
import type { StaffDetail } from "@/lib/planner-business-workspace";
import { OverviewMetricCard } from "../overview-metric-card";
import { ServiceDialog } from "../guest-services/service-ui";
import { StaffPaymentDialog, type StaffPaymentAction } from "./staff-payment-dialog";
import { usePayroll, staffPayReady, monthlySalary, salaryCadence, saveNextPayDate } from "@/lib/planner-payroll";
export { staffPayReady } from "@/lib/planner-payroll";
export function TeamSummary({staff,details,onStaff,readyFilter=false,onEdit}:{staff:PlannerTeamMember[];details:Record<string,StaffDetail>;onStaff:()=>void;readyFilter?:boolean;onEdit:(member:PlannerTeamMember)=>void}) {
 const profile=usePlannerProfile(),payroll=usePayroll(),today=budgetToday();
 const [dialog,setDialog]=useState<"payroll"|"history"|"date">(),[nextDate,setNextDate]=useState(""),[error,setError]=useState(""),[action,setAction]=useState<{member:PlannerTeamMember;kind:StaffPaymentAction}>();
 const ready=staff.filter(person=>staffPayReady(details[person.id])).length;
 const totals:Record<string,number>={};for(const person of staff){const detail=details[person.id];if(detail?.salary)totals[detail.currency]=(totals[detail.currency]||0)+monthlySalary(detail);}
 const nextPay=staff.filter(person=>details[person.id]?.payroll?.status!=="invited").map(person=>details[person.id]?.payroll?.nextPayDate||payroll.nextDate).filter(Boolean).sort()[0]||payroll.nextDate;
 const yearPayments=payroll.payments.filter(payment=>payment.date.slice(0,4)===today.slice(0,4)).sort((a,b)=>b.date.localeCompare(a.date));
 const received:Record<string,number>={};for(const payment of yearPayments)received[payment.currency]=(received[payment.currency]||0)+payment.amount;
 const money=(values:Record<string,number>)=>Object.entries(values).map(([currency,value])=>formatBudgetMoney(value,currency)).join(" + ")||"—";
 function open(value:typeof dialog){setError("");setDialog(value);}
 return <>
 <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
  <OverviewMetricCard label="Staff" value={staff.length} icon={UsersRound} tone="blue" detail="Show ready to pay" supportingText={`${ready} ready to pay · ${staff.filter(person=>details[person.id]?.payroll?.status!=="invited"&&!staffPayReady(details[person.id])).length} joined · ${staff.filter(person=>details[person.id]?.payroll?.status==="invited").length} invited`} pressed={readyFilter} onClick={onStaff}/>
  <OverviewMetricCard label="Monthly payroll" value={Object.keys(totals).length?money(totals):"Not set"} icon={CreditCard} tone="sage" detail="View monthly pay" supportingText={`${staff.filter(person=>details[person.id]?.salary>0).length} staff with pay set`} onClick={()=>open("payroll")}/>
  <OverviewMetricCard label="Paid this year" value={Object.keys(received).length?money(received):formatBudgetMoney(0,profile.defaultCurrency||"NGN")} icon={ReceiptText} tone="amber" supportingText={`${yearPayments.length} payments recorded`} detail="View this year" onClick={()=>open("history")}/>
  <OverviewMetricCard label="Next pay" value={nextPay?formatShortEventDate(nextPay):"Not set"} icon={CalendarDays} tone="orange" detail={nextPay?"View next pay date":"Set next pay date"} onClick={()=>{setNextDate(payroll.nextDate||nextPay||"");open("date");}}/>
 </div>
 {dialog&&<ServiceDialog covered={Boolean(action)} title={dialog==="date"?"Next pay date":dialog==="history"?`Payroll records · ${today.slice(0,4)}`:"Monthly payroll"} onClose={()=>setDialog(undefined)} footer={<div className="flex justify-end gap-2"><Button variant="outline" onClick={()=>setDialog(undefined)}>Close</Button>{dialog==="date"&&<Button type="submit" form="default-pay-date">Save pay date</Button>}</div>}>
 {dialog==="date"?<form id="default-pay-date" className="space-y-4" onSubmit={event=>{event.preventDefault();try{saveNextPayDate(nextDate);setDialog(undefined);}catch(problem){setError(problem instanceof Error?problem.message:"Could not save the date.");}}}><Input type="date" label="Default next pay date" helperText="Used for staff who do not have an individual pay date." required value={nextDate} onChange={event=>setNextDate(event.target.value)}/><ul className="divide-y divide-border-subtle">{staff.filter(person=>details[person.id]?.payroll?.nextPayDate).map(person=><li key={person.id} className="flex items-center justify-between gap-3 py-3 text-sm"><span>{person.name}<span className="mt-1 block text-text-tertiary">{formatShortEventDate(details[person.id].payroll!.nextPayDate!)}</span></span><Button variant="outline" size="sm" onClick={()=>{setDialog(undefined);onEdit(person);}}>Edit date</Button></li>)}</ul></form>:<div className="space-y-5">
 {dialog==="history"&&<><ul className="divide-y divide-border-subtle">{yearPayments.map(payment=><li key={payment.id} className="flex justify-between gap-3 py-3 text-sm"><span>{payment.name}<span className="mt-1 block text-text-secondary">{payment.kind||"Salary"} · {formatShortEventDate(payment.date)}</span></span><strong>{formatBudgetMoney(payment.amount,payment.currency)}</strong></li>)}</ul>{!yearPayments.length&&<p className="rounded-xl bg-[#f7f7f7] p-4 text-sm text-text-secondary">No payments recorded this year. Open a person’s history below to preview example records.</p>}</>}
 <ul className="divide-y divide-border-subtle">{staff.map(person=><li key={person.id} className="flex items-center justify-between gap-3 py-3"><div className="min-w-0"><p className="text-sm font-semibold">{person.name}</p>{dialog==="payroll"&&<><p className="mt-1 text-base">{details[person.id]?.salary?formatBudgetMoney(details[person.id].salary,details[person.id].currency):"Pay not set"}</p><p className="mt-1 text-sm text-text-tertiary">{details[person.id]?salaryCadence(details[person.id]):""}</p></>}</div><Button size="sm" variant="outline" onClick={()=>setAction({member:person,kind:dialog==="payroll"?"pay":"history"})}>{dialog==="payroll"?"Make a payment":"Payment history"}</Button></li>)}</ul>
 {!staff.length&&<p className="text-sm text-text-secondary">Add staff to set their pay.</p>}
 </div>}{error&&<p role="alert" className="mt-3 text-sm text-error">{error}</p>}</ServiceDialog>}
 {action&&<StaffPaymentDialog key={`${action.member.id}:${action.kind}`} member={action.member} detail={details[action.member.id]} kind={action.kind} owner onClose={()=>setAction(undefined)} onEdit={()=>{setAction(undefined);setDialog(undefined);onEdit(action.member);}}/>}
 </>;
}
