"use client";
import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select } from "@/components/ui/select";
import { formatBudgetMoney } from "@/lib/planner-budget";
import { eventGuestServices, serviceRemaining, submitServiceRequest, type GuestServiceOption, type ServiceActor, type ServiceRequestInput } from "@/lib/guest-services";
import type { PlannerEvent } from "@/lib/planner-events";
import { ServiceDialog } from "./service-ui";
import type { ServiceSave } from "./service-option-dialog";
export function ServiceRequestDialog({event,option,save,onClose,onSaved,actor="guest"}: {event:PlannerEvent;option:GuestServiceOption;save:ServiceSave;onClose:()=>void;onSaved?:()=>void;actor?:ServiceActor|"guest"}) {
  const [value,setValue]=useState<ServiceRequestInput>({optionId:option.id,roomTypeId:option.rooms[0]?.id,name:"",email:"",phone:"",quantity:1,arrival:"",departure:"",note:""});
  const [error,setError]=useState(""); const requestId=useRef<string|null>(null);
  const room=option.rooms.find(room=>room.id===value.roomTypeId), remaining=serviceRemaining(eventGuestServices(event),option,value.roomTypeId);
  const label=option.kind==="aso-ebi"?"Reserve option":option.kind==="accommodation"?"Request rooms":"Ask for help";
  return <ServiceDialog title={actor==="guest"?option.mode==="external"?"Ask the host":label:"Record a guest request"} description={option.title} onClose={onClose}><form className="space-y-4" onSubmit={e=>{e.preventDefault();try { requestId.current ||= crypto.randomUUID(); submitServiceRequest(event,option.kind,value,requestId.current,undefined,actor); if(save(current=>submitServiceRequest(current,option.kind,value,requestId.current!,undefined,actor))){onSaved?.();onClose();}else setError("Your request could not be saved. Your details are still here."); }catch(problem){setError(problem instanceof Error?problem.message:"Check your details.");}}}>
    <Input label="Guest name" required maxLength={120} value={value.name} onChange={e=>setValue({...value,name:e.target.value})}/><div className="grid gap-4 sm:grid-cols-2"><Input label="Email" optional type="email" value={value.email} onChange={e=>setValue({...value,email:e.target.value})}/><Input label="Phone / WhatsApp" optional type="tel" value={value.phone} onChange={e=>setValue({...value,phone:e.target.value})}/></div><p className="text-xs text-text-secondary">Add at least one contact so the host can reply.</p>
    {option.kind==="accommodation"&&option.mode==="managed"&&<Select label="Room type" value={value.roomTypeId} onValueChange={roomTypeId=>setValue({...value,roomTypeId})} options={option.rooms.map(room=>({value:room.id,label:`${room.name} · ${formatBudgetMoney(room.rate,option.currency)} / night`}))}/>}
    <Input label={option.kind==="accommodation"?"Number of rooms":option.kind==="aso-ebi"?"Quantity":"Number of guests"} type="number" min="1" max={remaining??999} step="1" required value={value.quantity} onChange={e=>setValue({...value,quantity:Number(e.target.value)})}/>
    {option.kind!=="aso-ebi"&&<div className="grid gap-4 sm:grid-cols-2"><Input label={option.kind==="accommodation"?"Check-in date":"Arrival date"} type="date" required={option.kind==="accommodation"&&option.mode==="managed"} value={value.arrival} onChange={e=>setValue({...value,arrival:e.target.value})}/>{option.kind==="accommodation"&&<Input label="Check-out date" type="date" required min={value.arrival||undefined} value={value.departure} onChange={e=>setValue({...value,departure:e.target.value})}/>}</div>}
    <Textarea label={option.kind==="visa-travel"?"What help do you need?":"Note for the host"} maxLength={1000} rows={3} value={value.note} onChange={e=>setValue({...value,note:e.target.value})}/>
    {option.kind==="visa-travel"&&<p className="rounded-xl border border-[#e0dced] bg-[#f7f5fc] p-3 text-xs leading-5 text-[#76678b]">NXTEVNT never stores passports or identity documents. Share only the help you need and how the host can reach you.</p>}
    <div className="rounded-xl bg-[#f5f8f5] p-4 text-xs leading-6 text-text-secondary">{option.mode==="external"?"The provider confirms your booking and availability. This note goes to the host; it does not make a booking.":option.kind==="accommodation"?<>{room?.total===undefined?"Availability is with the hotel. ":`${remaining} rooms available in the host’s allocation. `}The host confirms the room request. Rate: {formatBudgetMoney(room?.rate||0,option.currency)} per room, per night.</>:<>Estimate: <strong className="text-text-primary">{formatBudgetMoney(option.price*value.quantity,option.currency)}</strong>. No payment is taken here; the host confirms arrangements.</>}</div>
    {error&&<p role="alert" className="rounded-lg bg-error-soft px-3 py-2 text-sm text-error">{error}</p>}<div className="flex justify-end gap-2 border-t border-border-subtle pt-4"><Button type="button" variant="outline" onClick={onClose}>Cancel</Button><Button type="submit">{actor==="guest"?"Send request":"Save request"}</Button></div>
  </form></ServiceDialog>;
}
