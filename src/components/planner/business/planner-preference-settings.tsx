"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { useSearchParams } from "next/navigation";
import { Wallet, ClipboardCheck, Store, ImageIcon, Scale, CalendarDays, BriefcaseBusiness, Mail, Bell, BookOpenText, CalendarClock, HeartHandshake, UploadCloud, MessageSquareText, Star, Users, type PhosphorIcon } from "@/components/ui/icons";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";
import { usePlannerProfile, updatePlannerProfile } from "@/lib/planner-business";
import { usePlannerEvents } from "@/lib/planner-events";
import { draftQuoteFollowUp } from "@/lib/event-quotes";
import { nimiHelpGroups, seedNimiReviewPreferences, updateNimiPreferences, useNimiPreferences, type NimiFrequency } from "@/lib/nimi-preferences";
import { cn } from "@/lib/utils/cn";
import { NimiActivitySettings } from "./nimi-activity-settings";
import { NimiReachSettings } from "./nimi-reach-settings";
import { NimiGroupSettings } from "./nimi-group-settings";
import { NimiKnowledgeSettings, NimiSendSettings } from "./nimi-knowledge-settings";
import { NimiCard, NimiHeading, type NimiCommit } from "./nimi-settings-ui";

const sections:{id:string;title:string;Icon:PhosphorIcon}[]=[
 {id:"works",title:"How Nimi works for you",Icon:Star},{id:"frequency",title:"How often",Icon:CalendarClock},{id:"areas",title:"Where Nimi helps",Icon:HeartHandshake},{id:"activity",title:"What Nimi is doing",Icon:MessageSquareText},{id:"knowledge",title:"Things Nimi knows",Icon:BookOpenText},{id:"reach",title:"Reach me",Icon:Bell},{id:"groups",title:"Nimi in WhatsApp groups",Icon:Users},{id:"send",title:"Send things to Nimi",Icon:UploadCloud},
];
const areaIcons:Record<string,PhosphorIcon>={money:Wallet,tasks:ClipboardCheck,vendors:Store,guests:Users,decisions:Scale,moodboard:ImageIcon,inquiries:Mail,earnings:Wallet,team:Users};
const areaTones:Record<string,string>={money:"bg-[#fff3df] text-[#986017]",tasks:"bg-[#e5f4ec] text-[#2b7557]",vendors:"bg-[#eaf1fc] text-[#486d9e]",guests:"bg-[#eaf1fc] text-[#486d9e]",decisions:"bg-[#f0ebfa] text-[#795aaa]",moodboard:"bg-[#faedf4] text-[#a0577e]",inquiries:"bg-[#fff0e4] text-[#a9692d]",earnings:"bg-[#e5f4ec] text-[#2b7557]",team:"bg-[#f0ebfa] text-[#795aaa]"};
const frequencies:{value:NimiFrequency;title:string;detail:string}[]=[
 {value:"asked",title:"Only what I ask for",detail:"Reminders you set and anything you ask Nimi to send. Nothing else."},
 {value:"monthly",title:"Once a month",detail:"The month ahead across your events, and anything overdue."},
 {value:"weekly",title:"Once a week",detail:"Your week: what is due, what is late and what needs you."},
 {value:"daily",title:"Up to once a day",detail:"A short morning message, only when something needs you. Never more than once a day."},
];
export function NimiPreferenceSettings() {
 const search=useSearchParams(),profile=usePlannerProfile(),settings=useNimiPreferences(),events=usePlannerEvents();
 const menu=useRef<HTMLElement>(null);
 const [notice,setNotice]=useState(""),[error,setError]=useState("");
 const requested=search.get("nimi-section"),section=sections.find(item=>item.id===requested)?.id ?? "works";
 useEffect(()=>{try{seedNimiReviewPreferences();}catch{/* Preferences remain usable if the review fixtures cannot be added. */}},[events]);
 useEffect(()=>{if(!notice)return;const timer=window.setTimeout(()=>setNotice(""),3500);return()=>window.clearTimeout(timer);},[notice]);
 useEffect(()=>{const nav=menu.current,active=nav?.querySelector<HTMLElement>('[aria-current="page"]');if(nav&&active&&nav.scrollWidth>nav.clientWidth)nav.scrollTo({left:active.offsetLeft-nav.offsetLeft-(nav.clientWidth-active.clientWidth)/2,behavior:"instant"});},[section]);
 const commit:NimiCommit=(action,message="Saved")=>{try{action();setError("");setNotice(message);}catch(problem){setNotice("");setError(problem instanceof Error?problem.message:"Couldn’t save. Please try again.");}};
 function select(id:string) {const url=new URL(window.location.href);url.searchParams.set("nimi-section",id);window.history.pushState(null,"",url);setNotice("");setError("");}
 return <div className="grid min-w-0 items-start gap-5 lg:grid-cols-[274px_minmax(0,1fr)]">
  <nav ref={menu} aria-label="Nimi preferences sections" className="flex min-w-0 gap-1 overflow-x-auto rounded-2xl border border-border-subtle bg-white p-2 lg:sticky lg:top-5 lg:flex-col lg:overflow-visible">{sections.map(({id,title,Icon})=><button key={id} type="button" onClick={()=>select(id)} aria-current={section===id?"page":undefined} className={cn("flex min-h-11 shrink-0 items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-sm leading-5 outline-none focus-visible:ring-2 focus-visible:ring-brand-primary whitespace-nowrap",section===id?"bg-[#e6f3ed] font-semibold text-brand-primary":"text-text-secondary hover:bg-background-subtle")}><Icon aria-hidden="true" className="size-5 shrink-0" />{title}</button>)}</nav>
  <div className="min-w-0 space-y-5" aria-label={sections.find(item=>item.id===section)?.title}>
   {(notice||error)&&<p role={error?"alert":"status"} aria-live="polite" className={cn("fixed bottom-5 right-5 z-50 max-w-[calc(100vw-2.5rem)] rounded-xl border bg-white px-4 py-3 text-sm shadow-md",error?"border-error/30 text-error":"border-[#d5e7db] text-brand-primary")}>{error||notice}</p>}
   {section==="works"&&<>
    <div className="relative flex items-center justify-between gap-4 overflow-hidden rounded-2xl border border-[#dcebe3] bg-[linear-gradient(110deg,#e9f5ee,white_75%)] p-5 sm:p-6"><div className="max-w-lg"><h2 className="text-xl font-semibold">How Nimi works for you</h2><p className="mt-2 text-sm leading-6 text-text-secondary">Your style, your boundaries. Choose how our assistant helps you plan.</p></div><Image src="/images/brand/nimi-character.webp" alt="Nimi" width={112} height={112} className="hidden size-28 shrink-0 object-contain sm:block" /></div>
    <NimiCard><Switch label="Be my creative partner" description="Let Nimi suggest fresh ideas alongside your templates and signature style." checked={settings.creative} onCheckedChange={creative=>commit(()=>updateNimiPreferences(current=>({...current,creative})))} /><p className="mt-4 rounded-lg bg-background-subtle p-3 text-sm text-text-secondary">{settings.creative?"Fresh ideas are welcome. You choose what to keep.":"Your templates and signature style come first."}</p></NimiCard>
    <NimiCard title="When finding vendors, show" description="Choose where Nimi starts looking."><div role="group" aria-label="Vendor search preference" className="flex flex-wrap gap-2">{[{value:"favorites",label:"My favorites first"},{value:"mine",label:"My vendors first"},{value:"everyone",label:"Everyone on NXTEVNT"}].map(option=><button key={option.value} type="button" aria-pressed={settings.vendorOrder===option.value} onClick={()=>commit(()=>updateNimiPreferences(current=>({...current,vendorOrder:option.value as typeof current.vendorOrder})))} className={cn("min-h-11 rounded-lg border px-4 py-2 text-sm font-medium outline-none focus-visible:ring-2 focus-visible:ring-brand-primary",settings.vendorOrder===option.value?"border-brand-primary bg-[#e7f3eb] text-brand-primary":"border-border-subtle bg-white text-text-secondary hover:bg-background-subtle")}>{option.label}</button>)}</div>
    <details className="mt-5 border-t border-border-subtle pt-4"><summary className="min-h-9 cursor-pointer text-sm font-semibold text-brand-primary">Vendor message style</summary><div className="mt-3 flex flex-wrap gap-2">{[{value:"warm",label:"Warm & professional"},{value:"brief",label:"Brief & direct"}].map(item=><Button key={item.value} size="sm" variant={(profile.nimiTone??"warm")===item.value?"primary":"outline"} aria-pressed={(profile.nimiTone??"warm")===item.value} onClick={()=>commit(()=>updatePlannerProfile(current=>({...current,nimiTone:item.value as "warm"|"brief"})))}>{item.label}</Button>)}</div><p className="mt-3 whitespace-pre-wrap rounded-xl bg-background-subtle p-4 text-sm leading-6">{draftQuoteFollowUp("Eden Bloom","the reception","flowers",undefined,profile.nimiTone??"warm")}</p></details></NimiCard>
   </>}
   {section==="frequency"&&<><NimiHeading title="How often" description="How often Nimi may write to you without being asked." /><div role="radiogroup" aria-label="How often Nimi contacts you" className="space-y-3">{frequencies.map(option=><label key={option.value} className={cn("flex min-h-24 cursor-pointer items-start gap-3 rounded-2xl border p-5 transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-brand-primary",settings.frequency===option.value?"border-[#8eb39d] bg-[#edf6f0]":"border-border-subtle bg-white hover:border-[#b4c9bc]")}><input type="radio" name="nimi-frequency" value={option.value} checked={settings.frequency===option.value} onChange={()=>commit(()=>updateNimiPreferences(current=>({...current,frequency:option.value})))} className="mt-0.5 size-5 shrink-0 accent-[#245440]" /><span><span className="block text-base font-semibold">{option.title}</span><span className="mt-1 block text-sm leading-6 text-text-secondary">{option.detail}</span></span></label>)}</div><p className="text-sm leading-6 text-text-secondary">A reminder you set keeps its own time. These choices only change what Nimi sends, not what you see in NXTEVNT.</p></>}
   {section==="areas"&&<><NimiHeading title="Where Nimi helps" description="Choose what Nimi keeps an eye on for you." />{nimiHelpGroups.map(group=><NimiCard key={group.id}><div className="flex items-start gap-3"><span className="grid size-10 shrink-0 place-items-center rounded-xl bg-[#e5f3ec] text-brand-primary">{group.id==="events"?<CalendarDays className="size-5" />:<BriefcaseBusiness className="size-5" />}</span><div className="flex-1"><Switch label={group.title} description={settings.groupsEnabled[group.id]?`Nimi helps with ${group.areas.filter(area=>settings.areas[area.id]).length} of ${group.areas.length} areas.`:"Paused. Your choices below are kept."} checked={settings.groupsEnabled[group.id]} onCheckedChange={enabled=>commit(()=>updateNimiPreferences(current=>({...current,groupsEnabled:{...current.groupsEnabled,[group.id]:enabled}})))} /></div></div><div className="mt-5 divide-y divide-border-subtle border-t border-border-subtle">{group.areas.map(area=>{const Icon=areaIcons[area.id];return <div key={area.id} className="flex items-start gap-3 py-4 last:pb-0"><span className={cn("grid size-9 shrink-0 place-items-center rounded-lg",areaTones[area.id])}><Icon aria-hidden="true" className="size-5" /></span><div className="flex-1"><Switch label={area.title} description={area.detail} disabled={!settings.groupsEnabled[group.id]} checked={settings.areas[area.id]} onCheckedChange={enabled=>commit(()=>updateNimiPreferences(current=>({...current,areas:{...current.areas,[area.id]:enabled}})))} /></div></div>;})}</div></NimiCard>)}</>}
   {section==="activity"&&<NimiActivitySettings settings={settings} commit={commit} />}
   {section==="knowledge"&&<NimiKnowledgeSettings settings={settings} commit={commit} />}
   {section==="reach"&&<NimiReachSettings settings={settings} commit={commit} />}
   {section==="groups"&&<NimiGroupSettings settings={settings} commit={commit} />}
   {section==="send"&&<NimiSendSettings commit={commit} />}
  </div>
 </div>;
}
