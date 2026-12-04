"use client";
import { useState } from "react";
import { CalendarDays, ShieldCheck } from "@/components/ui/icons";
import { useBrowserReady, usePlannerEvents, updatePlannerEvent, type PlannerEvent } from "@/lib/planner-events";
import { eventGuestServices, serviceNames, type GuestServiceKind } from "@/lib/guest-services";
import { ServiceOptionCard } from "./service-option-card";
import { ServiceRequestDialog } from "./service-request-dialog";
import { ConciergePartner } from "./concierge-partner";
export function PublicGuestServices({id,kind}: {id:string;kind:GuestServiceKind}) {
  const event=usePlannerEvents().find(event=>(event.id===id||encodeURIComponent(event.id)===id)&&event.stage!=="prospect"&&!event.cancelledAt),ready=useBrowserReady();
  const [selected,setSelected]=useState<string|null>(null),[notice,setNotice]=useState("");
  if(!ready)return <main className="min-h-dvh bg-[#f5f8f3] p-6" aria-label="Loading guest services"/>;
  if(!event)return <main className="mx-auto max-w-lg p-8 text-center"><h1 className="text-xl font-semibold">Guest services unavailable</h1><p className="mt-2 text-sm text-text-secondary">Ask the host for a current link. In this prototype, links open in the browser where the event is saved.</p></main>;
  const options=eventGuestServices(event).options.filter(option=>option.kind===kind&&option.published),option=options.find(option=>option.id===selected);
  function save(recipe:(event:PlannerEvent)=>PlannerEvent){try {if(!event)return false;updatePlannerEvent(event.id,recipe);setNotice("Your request is with the host. They will confirm the arrangements with you.");return true;}catch{return false;}}
  return <main className="min-h-dvh bg-linear-to-br from-[#f1f6ef] via-[#fafbf7] to-[#f9f3e8] px-4 py-8 sm:px-6 sm:py-12"><div className="mx-auto max-w-5xl space-y-6"><header className="rounded-3xl border border-[#dce5db] bg-white px-6 py-8 sm:px-9"><p className="text-[10px] font-semibold uppercase tracking-[.2em] text-[#a28346]">NXTEVNT · A warm welcome</p><h1 className="mt-3 text-3xl font-semibold tracking-tight">{event.name}</h1><p className="mt-3 flex items-center gap-2 text-sm text-text-secondary"><CalendarDays className="size-4"/>{event.date||"Date to be confirmed"}</p><div className="mt-6 border-t border-border-subtle pt-5"><h2 className="text-xl font-semibold">{serviceNames[kind]}</h2><p className="mt-2 max-w-xl text-sm leading-6 text-text-secondary">{kind==="aso-ebi"?"Find your fabric or outfit and let the host know what you’d like.":kind==="accommodation"?"Find a place to stay. The host will confirm room requests; direct bookings are confirmed by the hotel.":"Everything you need for a smoother journey. Ask the host for the help you need."}</p></div></header>
    {kind==="visa-travel"&&<p className="flex gap-3 rounded-xl border border-[#e0d8ed] bg-[#f8f5fd] p-4 text-xs leading-5 text-[#6d5e80]"><ShieldCheck className="mt-0.5 size-4 shrink-0"/>NXTEVNT never stores passports or identity documents. Please do not enter identity-document details.</p>}{notice&&<p role="status" className="rounded-xl border border-[#c5dfcb] bg-[#eff9f1] p-4 text-sm text-brand-primary">{notice}</p>}
    {options.length?<div className="grid items-stretch gap-4 md:grid-cols-2">{options.map(option=><ServiceOptionCard key={option.id} event={event} option={option} onRequest={()=>setSelected(option.id)}/>)}</div>:<div className="rounded-2xl border border-dashed border-border-strong bg-white p-9 text-center"><h3 className="font-semibold">The host is getting things ready.</h3><p className="mt-2 text-sm text-text-secondary">Options will appear here when they’re published.</p></div>}{kind!=="aso-ebi"&&<ConciergePartner/>}<footer className="text-center text-[11px] leading-5 text-text-tertiary">Hosted with care on NXTEVNT · Prototype requests are saved in this browser.</footer>
  </div>{option&&<ServiceRequestDialog event={event} option={option} save={save} onClose={()=>setSelected(null)}/>}</main>;
}
