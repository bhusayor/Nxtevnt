"use client";
import { useState, useSyncExternalStore } from "react";
import { CalendarDays, CreditCard, ReceiptText, UsersRound } from "@/components/ui/icons";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { budgetToday, formatBudgetMoney } from "@/lib/planner-budget";
import { formatShortEventDate } from "@/lib/planner-events";
import type { PlannerTeamMember } from "@/lib/planner-team";
import type { StaffDetail } from "@/lib/planner-business-workspace";
import { OverviewMetricCard } from "../overview-metric-card";
import { ServiceDialog } from "../guest-services/service-ui";

type Payment = {id:string; memberId:string; name:string; date:string; amount:number; currency:string};
type Payroll = {nextDate:string; payments:Payment[]};
const key="nxtevnt.planner.payroll.v1", change="nxtevnt:payroll-changed", empty:Payroll={nextDate:"",payments:[]};
let raw:string|null|undefined, cached=empty;
function read() { if(typeof window==="undefined")return empty;try{const next=localStorage.getItem(key);if(next===raw)return cached;const value=next?JSON.parse(next):empty;raw=next;cached={nextDate:typeof value.nextDate==="string"?value.nextDate:"",payments:Array.isArray(value.payments)?value.payments.filter((p:Payment)=>p.id&&p.memberId&&/^\d{4}-\d{2}-\d{2}$/.test(p.date)&&Number.isFinite(p.amount)&&p.amount>0&&p.currency):[]};return cached;}catch{return empty;} }
function subscribe(cb:()=>void){window.addEventListener(change,cb);window.addEventListener("storage",cb);return()=>{window.removeEventListener(change,cb);window.removeEventListener("storage",cb);};}
function save(value:Payroll){localStorage.setItem(key,JSON.stringify(value));raw=undefined;window.dispatchEvent(new Event(change));}
export function TeamSummary({staff, details, onStaff}: {staff:PlannerTeamMember[];details:Record<string,StaffDetail>;onStaff:()=>void}) {
 const payroll=useSyncExternalStore(subscribe,read,()=>empty), today=budgetToday();
 const [dialog,setDialog]=useState<"payroll"|"history"|"date">(),[memberId,setMemberId]=useState(""),[date,setDate]=useState(today),[nextDate,setNextDate]=useState(""),[amount,setAmount]=useState(""),[error,setError]=useState("");
 const totals:Record<string,number>={};for(const person of staff){const detail=details[person.id];if(detail?.salary)totals[detail.currency]=(totals[detail.currency]||0)+detail.salary;}
 const received:Record<string,number>={};for(const payment of payroll.payments.filter(p=>p.date.slice(0,4)===today.slice(0,4)))received[payment.currency]=(received[payment.currency]||0)+payment.amount;
 const money=(values:Record<string,number>)=>Object.entries(values).map(([currency,value])=>formatBudgetMoney(value,currency)).join(" + ")||"—";
 function open(value:typeof dialog){setError("");setDialog(value);}
 return <>
 <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
  <OverviewMetricCard label="Staff" value={staff.length} icon={UsersRound} tone="blue" detail="View your staff" onClick={onStaff}/>
  <OverviewMetricCard label="Monthly payroll" value={money(totals)} icon={CreditCard} tone="sage" detail="View monthly pay" onClick={()=>open("payroll")}/>
  <OverviewMetricCard label="Paid this year" value={money(received)} icon={ReceiptText} tone="amber" detail="View this year" onClick={()=>open("history")}/>
  <OverviewMetricCard label="Next pay" value={payroll.nextDate?formatShortEventDate(payroll.nextDate):"Not set"} icon={CalendarDays} tone="amber" detail="Set next pay date" onClick={()=>{setNextDate(payroll.nextDate);open("date");}}/>
 </div>
 {dialog&&<ServiceDialog title={dialog==="date"?"Next pay date":dialog==="history"?"Payroll records":"Monthly payroll"} description="Record payments already made. No money is sent from here." onClose={()=>setDialog(undefined)}>
 {dialog==="date"?<form className="space-y-4" onSubmit={e=>{e.preventDefault();try{save({...payroll,nextDate});setDialog(undefined);}catch{setError("Could not save the date. Please try again.");}}}><Input type="date" label="Next pay date" required value={nextDate} onChange={e=>setNextDate(e.target.value)}/><Button type="submit">Save pay date</Button></form>:<div className="space-y-4">
 {dialog==="payroll"?<><ul className="divide-y divide-border-subtle">{staff.map(person=><li key={person.id} className="flex justify-between gap-3 py-3 text-sm"><span>{person.name}</span><strong>{details[person.id]?.salary?formatBudgetMoney(details[person.id].salary,details[person.id].currency):"Pay not set"}</strong></li>)}</ul>{staff.length>0&&<form className="space-y-3 border-t border-border-subtle pt-4" onSubmit={e=>{e.preventDefault();const member=staff.find(p=>p.id===memberId);if(!member||!date||date>today||!(Number(amount)>0)){setError("Choose a staff member, a past or current date and an amount above zero.");return;}try{save({...payroll,payments:[...payroll.payments,{id:crypto.randomUUID(),memberId,name:member.name,date,amount:Number(amount),currency:details[memberId]?.currency||"NGN"}]});setAmount("");open("history");}catch{setError("Could not save this payment. Please try again.");}}}><h3 className="text-base font-semibold">Record a payment</h3><Select label="Staff member" value={memberId||"none"} options={[{value:"none",label:"Choose staff"},...staff.map(p=>({value:p.id,label:p.name}))]} onValueChange={value=>{setMemberId(value);setAmount(details[value]?.salary?String(details[value].salary):"");}}/><Input label={`Amount (${details[memberId]?.currency||"NGN"})`} type="number" min="0.01" step="0.01" value={amount} onChange={e=>setAmount(e.target.value)} required/><Input type="date" label="Date paid" value={date} max={today} onChange={e=>setDate(e.target.value)} required/><Button type="submit">Record payment</Button></form>}</>:<ul className="divide-y divide-border-subtle">{payroll.payments.filter(p=>p.date.slice(0,4)===today.slice(0,4)).map(payment=><li key={payment.id} className="flex justify-between gap-3 py-3 text-sm"><span>{payment.name}<span className="block text-text-secondary">{formatShortEventDate(payment.date)}</span></span><strong>{formatBudgetMoney(payment.amount,payment.currency)}</strong></li>)}{!payroll.payments.some(p=>p.date.slice(0,4)===today.slice(0,4))&&<p className="py-3 text-sm text-text-secondary">No payroll payments recorded this year.</p>}</ul>}
 {!staff.length&&<p className="text-sm text-text-secondary">Add staff to set their monthly pay.</p>}
 </div>}{error&&<p role="alert" className="mt-3 text-sm text-error">{error}</p>}</ServiceDialog>}
 </>;
}
