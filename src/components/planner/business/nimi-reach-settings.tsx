"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, Bell, Check, Mail, Moon, Smartphone, ShieldCheck, WhatsApp } from "@/components/ui/icons";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { usePlannerProfile, updatePlannerProfile } from "@/lib/planner-business";
import { useCreditBalance } from "@/lib/planner-credits";
import { nimiTime, updateNimiPreferences, whatsappDeliveryState, type NimiPreferences } from "@/lib/nimi-preferences";
import { ServiceDialog } from "../guest-services/service-ui";
import { NimiCard, NimiHeading, NimiTag, type NimiCommit } from "./nimi-settings-ui";

/** Account and Nimi read the same channel values. */
export function NotificationChannels({commit}:{commit:NimiCommit}) {
 const profile=usePlannerProfile(),prefs=profile.accountPreferences;
 const email=prefs?.emailNotifications!==false,phone=prefs?.phoneNotifications!==false;
 const preferred=prefs?.mainNotificationChannel;
 const main=preferred==="email"&&email?"email":preferred==="phone"&&phone?"phone":email?"email":phone?"phone":undefined;
 function chooseMain(channel:"email"|"phone") {
  commit(()=>updatePlannerProfile(current=>({...current,accountPreferences:{...current.accountPreferences,mainNotificationChannel:channel,[channel==="email"?"emailNotifications":"phoneNotifications"]:true}})));
 }
 const channels=[
  {id:"phone" as const,label:"Phone notification",Icon:Smartphone,tone:"bg-[#eaf1fc] text-[#426fa7]"},
  {id:"email" as const,label:"Email",Icon:Mail,tone:"bg-[#f0ebfa] text-[#795aaa]"},
 ];
 return <NimiCard title="Channels" icon={<Bell />}>
  <div className="divide-y divide-border-subtle">
   {channels.map(row=><div key={row.id} className="flex min-h-20 items-center justify-between gap-3 py-3 first:pt-0">
    <div className="flex min-w-0 items-center gap-3">
     <span aria-hidden="true" className={`grid size-11 shrink-0 place-items-center rounded-xl ${row.tone}`}><row.Icon className="size-6" weight="duotone" /></span>
     <div><p className="text-base font-medium">{row.label}</p><p className="mt-1 text-sm text-text-tertiary">Free</p></div>
    </div>
    <label className="flex min-h-11 shrink-0 cursor-pointer items-center gap-2 text-sm text-text-secondary">
     <input type="radio" name="nimi-main-channel" aria-label={`${row.label} as main channel`} checked={main===row.id} onChange={()=>chooseMain(row.id)} className="size-5 accent-[#245440]" />Main
    </label>
   </div>)}
   <div className="flex min-h-20 items-center justify-between gap-3 py-3">
    <div className="flex min-w-0 items-center gap-3">
     <span aria-hidden="true" className="grid size-11 shrink-0 place-items-center rounded-xl bg-[#e5f5ec] text-[#2d8056]"><WhatsApp className="size-6" weight="duotone" /></span>
     <div><p className="flex flex-wrap items-center gap-2 text-base font-medium">WhatsApp <NimiTag>Coming soon</NimiTag></p><p className="mt-1 text-sm text-text-tertiary">Uses credits</p></div>
    </div>
    <label className="flex min-h-11 shrink-0 items-center gap-2 text-sm text-text-disabled"><input type="radio" name="nimi-main-channel" aria-label="WhatsApp as main channel, coming soon" disabled className="size-5" />Main</label>
   </div>
  </div>
  <p className="mt-3 text-sm leading-6 text-text-secondary">Email and phone notifications are free. WhatsApp uses credits.</p>
 </NimiCard>;
}

const deliveryStates=[{id:"unconfirmed",label:"Not confirmed",detail:"Confirm the number you want Nimi to use."},{id:"waiting",label:"Waiting for you to confirm",detail:"Finish the confirmation in WhatsApp."},{id:"on",label:"On",detail:"Your number is confirmed and ready for delivery."},{id:"stopped",label:"Paused · You replied STOP",detail:"Reply START on WhatsApp to resume."},{id:"credits",label:"Paused · No credits left",detail:"Add credits to resume. Your number stays confirmed."}];
export function NimiReachSettings({settings,commit}:{settings:NimiPreferences;commit:NimiCommit}) {
 const profile=usePlannerProfile(),balance=useCreditBalance(),[confirm,setConfirm]=useState(false);
 const state=whatsappDeliveryState(settings.whatsapp,profile.phone,balance),current=deliveryStates.find(row=>row.id===state)!;
 const zone=profile.timeZone||"Africa/Lagos";
 const valid=/^\+?[1-9][\d\s().-]{7,23}$/.test(profile.phone);
 return <><NimiHeading title="Reach me" description="How NXTEVNT and Nimi get to you." /><NotificationChannels commit={commit} />
  <NimiCard title="WhatsApp number" icon={<WhatsApp />}>
   <div className="flex flex-wrap items-center justify-between gap-4"><div className="flex flex-wrap items-center gap-3"><span className="rounded-lg bg-background-subtle px-3 py-2 text-base font-medium">{profile.phone||"Add your number in Account"}</span><NimiTag tone={state==="on"?"green":state==="unconfirmed"?"neutral":"amber"}>{current.label}</NimiTag></div>{state==="on"?<span className="inline-flex items-center gap-2 text-sm text-brand-primary"><Check className="size-4" />Number confirmed</span>:state==="credits"?<Link href="/planner/settings?tab=wallet&view=buy" className="inline-flex min-h-10 items-center gap-2 text-sm font-semibold text-brand-primary">Buy credits<ArrowRight className="size-4" /></Link>:<Button size="sm" variant="outline" disabled={!valid} onClick={()=>setConfirm(true)}>{state==="waiting"?"Continue confirmation":state==="stopped"?"Resume WhatsApp":"Confirm on WhatsApp"}</Button>}</div>
   <p className="mt-4 text-sm leading-6 text-text-secondary">NXTEVNT will send the reminders and round-ups you choose to this WhatsApp number.</p><p className="mt-2 text-sm text-text-tertiary">Filled from your account phone. <Link href="/planner/settings?tab=account" className="inline-flex min-h-9 items-center font-medium text-brand-primary hover:underline">Change in Account</Link></p>
   {(state==="stopped"||state==="credits")&&<p className="mt-3 rounded-lg bg-[#fff4df] p-3 text-sm text-[#805b1f]">{current.detail}</p>}
   <details className="mt-4 border-t border-border-subtle pt-3"><summary className="min-h-9 cursor-pointer text-sm font-medium text-brand-primary">WhatsApp delivery states</summary><ul className="mt-3 divide-y divide-border-subtle">{deliveryStates.map(row=><li key={row.id} className="flex flex-wrap items-start justify-between gap-2 py-3"><div><p className="text-sm font-semibold">{row.label}</p><p className="mt-1 text-sm text-text-secondary">{row.detail}</p></div>{state===row.id&&<NimiTag>Current state</NimiTag>}</li>)}</ul></details>
  </NimiCard>
  <NimiCard><div className="flex flex-wrap items-center justify-between gap-3 pb-4"><div><p className="text-base font-semibold">Time zone</p><p className="mt-1 text-sm text-text-secondary">{zone==="Africa/Lagos"?"West Africa Time (Lagos)":zone.replaceAll("_"," ")}</p></div><Link href="/planner/settings?tab=account#settings-region" className="inline-flex min-h-10 items-center text-sm font-semibold text-brand-primary">Change in Account</Link></div><div className="border-t border-border-subtle py-5"><div className="flex items-start gap-3"><Moon className="mt-1 size-5 shrink-0 text-brand-primary" /><div className="flex-1"><Switch label="Quiet hours" description={`Nothing between ${nimiTime(settings.quietHours.from)} and ${nimiTime(settings.quietHours.to)}.`} checked={settings.quietHours.enabled} onCheckedChange={enabled=>commit(()=>updateNimiPreferences(current=>({...current,quietHours:{...current.quietHours,enabled}})))} /></div></div>{settings.quietHours.enabled&&<div className="mt-4 grid max-w-sm grid-cols-2 gap-3"><Input type="time" label="From" value={settings.quietHours.from} onChange={e=>commit(()=>updateNimiPreferences(current=>({...current,quietHours:{...current.quietHours,from:e.target.value}})))} /><Input type="time" label="To" value={settings.quietHours.to} onChange={e=>commit(()=>updateNimiPreferences(current=>({...current,quietHours:{...current.quietHours,to:e.target.value}})))} /></div>}</div><div className="flex items-start gap-3 border-t border-border-subtle pt-5"><ShieldCheck className="mt-1 size-5 shrink-0 text-brand-primary" /><div className="flex-1"><Switch label="Keep amounts and names out of messages" description="Messages say something needs you, without the money or who it is about." checked={settings.hideSensitive} onCheckedChange={hideSensitive=>commit(()=>updateNimiPreferences(current=>({...current,hideSensitive})))} /></div></div></NimiCard>
  {confirm&&<ServiceDialog title="Confirm on WhatsApp" description={profile.phone} onClose={()=>setConfirm(false)} footer={<div className="flex justify-end gap-2"><Button variant="outline" onClick={()=>setConfirm(false)}>Cancel</Button><Button onClick={()=>{commit(()=>updateNimiPreferences(current=>({...current,whatsapp:{number:profile.phone,state:"waiting"}})),"Number saved for WhatsApp confirmation.");setConfirm(false);}}>Use this number</Button></div>}><p className="rounded-xl bg-[#edf6f0] p-4 text-sm leading-6 text-text-secondary">WhatsApp delivery is coming soon. Keep this number ready; you’ll confirm it in WhatsApp when delivery opens.</p></ServiceDialog>}
 </>;
}
export function NotificationsCard() {const [message,setMessage]=useState("");const commit:NimiCommit=action=>{try{action();setMessage("Saved");}catch(problem){setMessage(problem instanceof Error?problem.message:"Couldn’t save.");}};return <div><NotificationChannels commit={commit} />{message&&<p role="status" className="mt-2 text-sm text-text-secondary">{message}</p>}</div>;}
