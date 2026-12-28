"use client";

import { Tooltip } from "@/components/ui/tooltip";
import type { StaffCheckIn } from "@/lib/planner-business-workspace";
import type { PlannerTeamMember } from "@/lib/planner-team";
import { canCheckIn, checkInRatingLabel, monthLabel } from "@/lib/team-performance";
import { cn } from "@/lib/utils/cn";

export const ratingColors = { Outstanding:"bg-[#405edf] text-white", Strong:"bg-[#2e8053] text-white", Steady:"bg-[#9dd1b4] text-[#173e2b]", Slipping:"bg-[#e98a00] text-[#352000]", Struggling:"bg-[#d92f35] text-white" };
export const staffColors = ["#405edf", "#2e8053", "#db8500", "#29829c", "#b94d86"];
export function StaffAvatar({member,index=0,large=false}:{member:PlannerTeamMember;index?:number;large?:boolean}) {
  return <span aria-hidden="true" style={{backgroundColor:staffColors[index%staffColors.length]}} className={cn("grid shrink-0 place-items-center rounded-full font-medium text-white",large?"size-16 text-xl":"size-10 text-sm")}>{member.name.trim().split(/\s+/).slice(0,2).map(part=>part[0]).join("")}</span>;
}
export function RatingBadge({record,showDate=true}:{record:StaffCheckIn;showDate?:boolean}) {
  return <span className={cn("inline-flex whitespace-nowrap rounded-full px-2.5 py-1 text-sm font-medium",ratingColors[checkInRatingLabel(record.rating)])}>{checkInRatingLabel(record.rating)}{showDate?` · ${monthLabel(record.month,true)}`:""}</span>;
}
export function NoteDot({steady=false}:{steady?:boolean}) {
  return <span data-note-dot aria-hidden="true" className={cn("absolute left-1/2 top-1/2 size-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full",steady?"bg-[#245a3c]":"bg-white")}/>;
}
export function YearStrip({member,history,year,today,owner,onSelect,labels=false}:{member:PlannerTeamMember;history:StaffCheckIn[];year:string;today:string;owner:boolean;onSelect:(month:string,record?:StaffCheckIn)=>void;labels?:boolean}) {
  return <div className="grid grid-cols-12 gap-1" aria-label={`${member.name} ratings in ${year}`}>{Array.from({length:12},(_,i)=>{
    const month=`${year}-${String(i+1).padStart(2,"0")}`,record=history.find(record=>record.month===month),future=month>today.slice(0,7),available=!future&&(Boolean(record)||canCheckIn(member,month))&&(owner||Boolean(record));
    const status=record?checkInRatingLabel(record.rating):future?"Ahead — month not reached":"Not rated";
    return <div className="min-w-0" key={month}><Tooltip content={<div><p className="font-semibold">{monthLabel(month)} · {status}</p>{record?.note.trim()&&<p className="mt-1 break-words">{record.note.length>180?`${record.note.slice(0,180)}…`:record.note}</p>}</div>}><button type="button" style={{minWidth:24}} aria-label={`${member.name} · ${monthLabel(month)} · ${status}${record?.note.trim()?" · Note added":""}`} aria-disabled={!available} onClick={()=>{if(available)onSelect(month,record);}} className={cn("grid h-9 min-w-6 w-full place-items-center rounded-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-primary",!available?"cursor-default":"hover:ring-2 hover:ring-brand-primary/30")}><span aria-hidden="true" className={cn("relative block h-5 w-full rounded-full border-2",future?"border-dashed border-[#dfe3e8] bg-white":record?cn("border-transparent",ratingColors[checkInRatingLabel(record.rating)]):"border-transparent bg-[#eceef1]")}>{record?.note.trim()&&<NoteDot steady={checkInRatingLabel(record.rating)==="Steady"}/>}</span></button></Tooltip>{labels&&<span className="block text-center text-xs text-text-tertiary">{new Date(`${month}-01T12:00:00Z`).toLocaleDateString("en-GB",{month:"short",timeZone:"UTC"})}</span>}</div>;
  })}</div>;
}
