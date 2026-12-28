"use client";

import { useState } from "react";
import { ChevronDown, Check } from "@/components/ui/icons";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select } from "@/components/ui/select";
import { saveStaffCheckIns, useBusinessWorkspace, type StaffCheckIn } from "@/lib/planner-business-workspace";
import { checkInRatingLabel, checkInRatings, monthLabel } from "@/lib/team-performance";
import type { performanceRows } from "@/lib/team-performance";
import { cn } from "@/lib/utils/cn";
import { ServiceDialog } from "../guest-services/service-ui";
import { RatingBadge, ratingColors, StaffAvatar } from "./team-performance-ui";

type Row=ReturnType<typeof performanceRows>[number];
type Draft={rating?:StaffCheckIn["rating"];note:string;helpingOn:string};
export function TeamMonthlyCheckIn({rows,month,onClose,onSaved}:{rows:Row[];month:string;onClose:()=>void;onSaved:(count:number)=>void}) {
  const store=useBusinessWorkspace();
  const [drafts,setDrafts]=useState<Record<string,Draft>>(()=>Object.fromEntries(rows.map(row=>{const saved=row.current||(store.checkInDrafts||[]).find(draft=>draft.memberId===row.member.id&&draft.month===month);return [row.member.id,{rating:row.current?checkInRatingLabel(row.current.rating):undefined,note:saved?.note||"",helpingOn:saved?.helpingOn===undefined?"":String(saved.helpingOn)}];})));
  const [baseline]=useState(drafts);
  const [expanded,setExpanded]=useState<string[]>(()=>rows.filter(row=>!row.current).map(row=>row.member.id)),[error,setError]=useState(""),[confirmClose,setConfirmClose]=useState(false),[remind,setRemind]=useState("off"),[saved,setSaved]=useState<number>();
  const count=rows.filter(row=>drafts[row.member.id].rating).length;
  const dirty=JSON.stringify(drafts)!==JSON.stringify(baseline);
  function change(id:string,value:Partial<Draft>){setDrafts(current=>({...current,[id]:{...current[id],...value}}));setError("");}
  function save(complete:boolean){
    if(complete&&count!==rows.length){setError(`Choose a rating for ${rows.length-count} more ${rows.length-count===1?"person":"people"}, or save your progress.`);return;}
    try {
      const now=new Date().toISOString();
      saveStaffCheckIns(rows.filter(row=>drafts[row.member.id].rating).map(row=>{const draft=drafts[row.member.id];return {id:row.current?.id||crypto.randomUUID(),memberId:row.member.id,month,rating:draft.rating!,note:draft.note,helpingOn:draft.helpingOn===""?undefined:Number(draft.helpingOn),sharedWith:row.current?.sharedWith,updatedAt:now};}),rows.filter(row=>!drafts[row.member.id].rating).map(row=>({memberId:row.member.id,month,note:drafts[row.member.id].note,helpingOn:drafts[row.member.id].helpingOn===""?undefined:Number(drafts[row.member.id].helpingOn)})));
      if(remind==="off")onSaved(count);else setSaved(count);
    }catch(problem){setError(problem instanceof Error?problem.message:"Could not save this check-in.");}
  }
  function calendarReminder(){
    const now=new Date(),date=new Date(Date.UTC(now.getFullYear(),now.getMonth()+1,Number(remind),9));
    const stamp=date.toISOString().replace(/[-:]/g,"").replace(/\.\d{3}Z$/,"Z");
    const file=new Blob([`BEGIN:VCALENDAR\r\nVERSION:2.0\r\nPRODID:-//NXTEVNT//Team check-in//EN\r\nBEGIN:VEVENT\r\nUID:${crypto.randomUUID()}@nxtevnt\r\nDTSTAMP:${new Date().toISOString().replace(/[-:]/g,"").replace(/\.\d{3}Z$/,"Z")}\r\nDTSTART:${stamp}\r\nDURATION:PT10M\r\nSUMMARY:Finish your team check-in\r\nDESCRIPTION:Open NXTEVNT to review your team.\r\nEND:VEVENT\r\nEND:VCALENDAR\r\n`],{type:"text/calendar"}),url=URL.createObjectURL(file),link=document.createElement("a");link.href=url;link.download="team-check-in-reminder.ics";link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
  }
  const footer=saved!==undefined?<div className="flex flex-wrap justify-end gap-2"><Button variant="outline" onClick={calendarReminder}>Add reminder to calendar</Button><Button onClick={()=>onSaved(saved)}>Done</Button></div>:confirmClose?<div className="space-y-3"><p className="text-sm">Leave without saving your changes?</p><div className="flex flex-wrap justify-end gap-2"><Button variant="outline" onClick={()=>setConfirmClose(false)}>Keep editing</Button><Button variant="outline" onClick={onClose}>Discard changes</Button><Button onClick={()=>save(false)}>Save progress</Button></div></div>:<div className="space-y-2"><div className="flex flex-wrap items-center justify-between gap-3"><p aria-live="polite" className="text-sm text-text-secondary">{count} of {rows.length} rated</p><div className="flex flex-wrap gap-2"><Button variant="outline" onClick={()=>save(false)}>Save what I’ve done, finish later</Button><Button onClick={()=>save(true)}>Save check-in</Button></div></div><div className="ml-auto max-w-64"><Select ariaLabel="Check-in reminder" value={remind} onValueChange={setRemind} options={[{value:"off",label:"No reminder"},{value:"1",label:"Remind me on the 1st"},{value:"3",label:"Remind me on the 3rd"}]} /></div></div>;
  return <ServiceDialog wide title={`${monthLabel(month)} check-in`} description={`${rows.length} people · Your notes stay private unless you have chosen to share a check-in.`} onClose={()=>{if(saved!==undefined)onSaved(saved);else if(dirty)setConfirmClose(true);else onClose();}} footer={footer} bodyClassName="space-y-3 bg-[#f7f7f7] p-4 sm:p-6">
    {saved!==undefined?<div role="status" className="space-y-3 rounded-xl bg-white p-6"><Check className="size-8 text-success"/><h3 className="text-lg font-semibold">Check-in saved</h3><p className="text-sm text-text-secondary">Add the reminder to your calendar for the {remind}{remind==="1"?"st":"rd"} of next month.</p></div>:<>{error&&<p role="alert" className="rounded-lg bg-error-soft p-3 text-sm text-error">{error}</p>}{rows.map((row,index)=>{
      const draft=drafts[row.member.id],open=expanded.includes(row.member.id),record={...row.current,rating:draft.rating!} as StaffCheckIn;
      return <section key={row.member.id} className="overflow-hidden rounded-2xl border border-border-subtle bg-white">
        <button type="button" aria-expanded={open} aria-controls={`check-in-${row.member.id}`} onClick={()=>setExpanded(values=>open?values.filter(id=>id!==row.member.id):[...values,row.member.id])} className="flex min-h-20 w-full items-center gap-3 p-4 text-left"><StaffAvatar member={row.member} index={index}/><span className="min-w-0 flex-1"><span className="block text-base font-semibold">{row.member.name}</span>{open&&<span className="mt-1 block text-sm text-text-tertiary">Leading {row.leading} · {row.openTasks} open · {row.overdue} overdue</span>}</span>{!open&&draft.rating&&<RatingBadge record={record} showDate={false}/>}<span className="shrink-0 text-text-secondary">{open?<ChevronDown className="size-5 rotate-180"/>:<ChevronDown className="size-5"/>}</span></button>
        {open&&<div id={`check-in-${row.member.id}`} className="space-y-4 px-4 pb-5"><fieldset><legend className="sr-only">Rating for {row.member.name}</legend><div className="grid grid-cols-2 gap-2 sm:grid-cols-5">{checkInRatings.map(rating=><button key={rating} type="button" aria-pressed={draft.rating===rating} onClick={()=>change(row.member.id,{rating})} className={cn("min-h-11 rounded-xl border px-2 py-2 text-sm font-medium",draft.rating===rating?cn("border-transparent",ratingColors[rating]):"border-border-default bg-white text-text-secondary hover:border-brand-primary")}>{rating}</button>)}</div></fieldset><Textarea label={`Note for ${row.member.name}`} optional value={draft.note} maxLength={3000} rows={2} placeholder="A note for the record — e.g. what a client said" onChange={event=>change(row.member.id,{note:event.target.value})}/><Input label={`Helping on · ${row.member.name}`} optional type="number" min="0" step="1" placeholder="Number of events" value={draft.helpingOn} onChange={event=>change(row.member.id,{helpingOn:event.target.value})}/>{row.current?.sharedWith&&<p className="text-sm text-text-secondary">This check-in keeps its existing sharing choice.</p>}</div>}
      </section>;
    })}</>}
  </ServiceDialog>;
}
