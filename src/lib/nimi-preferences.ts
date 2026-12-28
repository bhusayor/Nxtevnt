"use client";

import { useMemo, useSyncExternalStore } from "react";
import { getPlannerProfile } from "./planner-business";
import { getAreaAccess, type EventArea } from "./event-access";
import { guestScheduledInstant } from "./guest-message-scheduling";
import { businessViewer } from "./planner-business-workspace";
import { getPlannerEventById, getPlannerEvents, getEventNotes, taskStatus, updatePlannerEvent, type PlannerEvent } from "./planner-events";

export type NimiFrequency = "asked" | "monthly" | "weekly" | "daily";
export type NimiRoutine = { id: string; name: string; detail: string; day: string; time: string; channel: "Email" | "WhatsApp"; paused: boolean };
export type NimiOngoing = { id: string; title: string; detail: string; eventId: string; status: "Looking" | "Watching" | "Done"; paused: boolean };
export type NimiReminder = { id: string; title: string; eventId: string; date: string; time: string; taskId: string; paused: boolean; scheduledFor?: string; timeZone?: string };
export type NimiFact = { id: string; text: string; source?: string; createdAt?: string; updatedAt?: string };
export type NimiIntake = {id:string;title:string;detail:string;source:"Email"|"Google Sheet"|"In the app";receivedAt:string;status:"pending"|"filed";eventId?:string;destination?:"notes"|"files"|"guests"|"budget"};
export type NimiSuggestion = { id: string; title: string; detail: string; kind: "note" | "task"; status: "pending" | "approved" | "dismissed"; createdAt: string };
export type NimiGroup = { id: string; name: string; account: string; eventId: string; state: "linked" | "waiting" | "paused"; suggestions: NimiSuggestion[] };
export type NimiPreferences = {
  creative: boolean; vendorOrder: "favorites" | "mine" | "everyone"; frequency: NimiFrequency;
  groupsEnabled: Record<string, boolean>; areas: Record<string, boolean>;
  routines: NimiRoutine[]; ongoing: NimiOngoing[]; reminders: NimiReminder[]; facts: NimiFact[]; shareFacts: boolean; groups: NimiGroup[];
  quietHours: {enabled:boolean;from:string;to:string}; hideSensitive:boolean; senderEmails:string[]; intake:NimiIntake[];
  whatsapp: { number: string; state: "unconfirmed" | "waiting" | "on" | "stopped" };
};
export const nimiHelpGroups = [
  { id: "events", title: "My events", areas: [
    { id: "money", title: "Money", detail: "Unpriced items, budgets, vendor payments and client instalments." },
    { id: "tasks", title: "Tasks", detail: "Late tasks, approaching deadlines, unassigned work and new comments." },
    { id: "vendors", title: "Vendors and quotes", detail: "Expiring quotes, quiet vendors and services still to book." },
    { id: "guests", title: "Guests", detail: "RSVP changes and guest numbers to confirm with your caterer." },
    { id: "decisions", title: "Decisions", detail: "Decisions waiting on your client and choices needed soon." },
    { id: "moodboard", title: "Mood board", detail: "New comments and image choices from your client or team." },
  ] },
  { id: "business", title: "My business", areas: [
    { id: "inquiries", title: "Client inquiries", detail: "New inquiries and follow-ups that need your attention." },
    { id: "earnings", title: "Invoices and earnings", detail: "Unpaid invoices and planning fees still to collect." },
    { id: "team", title: "My team", detail: "Team workload and work that needs an owner." },
  ] },
] as const;
const key = "nxtevnt.planner.nimi-preferences.v1", changed = "nxtevnt:nimi-preferences-changed";
export function defaultNimiPreferences(): NimiPreferences { return { creative: false, vendorOrder: "mine", frequency: "asked", groupsEnabled: { events: true, business: true }, areas: Object.fromEntries(nimiHelpGroups.flatMap(group => group.areas.map(area => [area.id, true]))), routines: [], ongoing: [], reminders: [], facts: [], shareFacts: false, groups: [], quietHours:{enabled:true,from:"21:00",to:"07:00"}, hideSensitive:false,senderEmails:[],intake:[], whatsapp: { number: "", state: "unconfirmed" } }; }
function raw() { try { return typeof window === "undefined" ? "{}" : window.localStorage.getItem(key) || "{}"; } catch { return "{}"; } }
function parse(value: string): NimiPreferences {
  const defaults = defaultNimiPreferences();
  try {
    const data = JSON.parse(value);
    if (!data || typeof data !== "object" || Array.isArray(data)) return defaults;
    const entries = <T extends {id:string}>(rows: unknown): T[] => Array.isArray(rows) ? rows.filter(item => item && typeof item.id === "string") : [];
    return { ...defaults, creative: data.creative === true, vendorOrder: ["favorites","mine","everyone"].includes(data.vendorOrder) ? data.vendorOrder : defaults.vendorOrder, frequency: ["asked","monthly","weekly","daily"].includes(data.frequency) ? data.frequency : defaults.frequency,
      quietHours: {enabled:data.quietHours?.enabled!==false,from:/^([01]\d|2[0-3]):[0-5]\d$/.test(data.quietHours?.from)?data.quietHours.from:"21:00",to:/^([01]\d|2[0-3]):[0-5]\d$/.test(data.quietHours?.to)?data.quietHours.to:"07:00"}, hideSensitive:data.hideSensitive===true,senderEmails:Array.isArray(data.senderEmails)?data.senderEmails.filter((email:unknown)=>typeof email==="string"&&/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)):[],intake:entries<NimiIntake>(data.intake).filter(row=>typeof row.title==="string"&&typeof row.detail==="string"&&typeof row.receivedAt==="string"&&Number.isFinite(Date.parse(row.receivedAt))&&["Email","Google Sheet","In the app"].includes(row.source)&&["pending","filed"].includes(row.status)),
      groupsEnabled: { ...defaults.groupsEnabled, ...data.groupsEnabled }, areas: { ...defaults.areas, ...data.areas }, routines: entries<NimiRoutine>(data.routines).filter(row=>typeof row.name==="string"&&typeof row.detail==="string"&&typeof row.day==="string"&&typeof row.time==="string"&&["Email","WhatsApp"].includes(row.channel)), ongoing: entries<NimiOngoing>(data.ongoing).filter(row=>typeof row.title==="string"&&typeof row.detail==="string"&&typeof row.eventId==="string"&&["Looking","Watching","Done"].includes(row.status)), reminders: entries<NimiReminder>(data.reminders).filter(row=>typeof row.title==="string"&&typeof row.eventId==="string"&&typeof row.date==="string"&&typeof row.time==="string"&&typeof row.taskId==="string"), facts: entries<NimiFact>(data.facts).filter(row=>typeof row.text==="string").map(row=>({...row,source:typeof row.source==="string"?row.source:undefined,createdAt:typeof row.createdAt==="string"&&Number.isFinite(Date.parse(row.createdAt))?row.createdAt:undefined,updatedAt:typeof row.updatedAt==="string"&&Number.isFinite(Date.parse(row.updatedAt))?row.updatedAt:undefined})), shareFacts: data.shareFacts === true,
      groups: entries<NimiGroup>(data.groups).filter(group=>typeof group.name==="string"&&typeof group.account==="string"&&typeof group.eventId==="string"&&["linked","waiting","paused"].includes(group.state)).map(group => ({...group,suggestions:entries<NimiSuggestion>(group.suggestions).filter(row=>typeof row.title==="string"&&typeof row.detail==="string"&&typeof row.createdAt==="string"&&["note","task"].includes(row.kind)&&["pending","approved","dismissed"].includes(row.status))})), whatsapp: data.whatsapp && ["unconfirmed","waiting","on","stopped"].includes(data.whatsapp.state) && typeof data.whatsapp.number === "string" ? data.whatsapp : defaults.whatsapp };
  } catch { return defaults; }
}
function subscribe(callback: () => void) { window.addEventListener(changed,callback);window.addEventListener("storage",callback);return()=>{window.removeEventListener(changed,callback);window.removeEventListener("storage",callback);}; }
export function getNimiPreferences() { return parse(raw()); }
export function useNimiPreferences() { const value=useSyncExternalStore(subscribe,raw,()=>"{}");return useMemo(()=>parse(value),[value]); }
function write(value:NimiPreferences) { if(businessViewer()!=="owner") throw Error("Only the account owner can change Nimi preferences.");window.localStorage.setItem(key,JSON.stringify(value));window.dispatchEvent(new Event(changed)); }
export function updateNimiPreferences(recipe:(current:NimiPreferences)=>NimiPreferences) { const next=recipe(getNimiPreferences());write(next);return next; }
export const nimiWeekdays = ["Sunday","Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"];
export function saveNimiRoutine(input:NimiRoutine) {
  if(!input.name.trim() || !input.detail.trim() || !nimiWeekdays.includes(input.day) || !/^([01]\d|2[0-3]):[0-5]\d$/.test(input.time) || !["Email","WhatsApp"].includes(input.channel)) throw Error("Add a routine name, what Nimi should do, and a valid day and time.");
  updateNimiPreferences(current=>({...current,routines:[...current.routines.filter(row=>row.id!==input.id),{...input,name:input.name.trim(),detail:input.detail.trim()}]}));
}
export function saveNimiOngoing(input:NimiOngoing) {
  if(!input.title.trim() || !input.detail.trim() || !["Looking","Watching","Done"].includes(input.status)) throw Error("Add a title and tell Nimi what to keep working on.");
  if(input.eventId) activeEvent(input.eventId);
  updateNimiPreferences(current=>({...current,ongoing:[...current.ongoing.filter(row=>row.id!==input.id),{...input,title:input.title.trim(),detail:input.detail.trim()}]}));
}
export function saveNimiFact(input:NimiFact) {
  if(!input.text.trim() || input.text.trim().length>1000) throw Error("Add a fact of up to 1,000 characters.");
  updateNimiPreferences(current=>{const existing=current.facts.find(row=>row.id===input.id);if(!existing&&current.facts.length>=20)throw Error("Nimi can keep 20 facts. Edit or remove one before adding another.");const fact={...existing,...input,text:input.text.trim(),source:existing?.source||"You told me",createdAt:existing?.createdAt||new Date().toISOString(),...(existing?{updatedAt:new Date().toISOString()}: {})};return {...current,facts:existing?current.facts.map(row=>row.id===input.id?fact:row):[...current.facts,fact]};});
}
export function addNimiSenderEmail(value:string) {
 const email=value.trim().toLowerCase();if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))throw Error("Enter a valid email address.");
 const profile=getPlannerProfile(),primary=(profile.accountPreferences?.loginEmail||profile.email||"").toLowerCase();
 updateNimiPreferences(current=>{if(email===primary||current.senderEmails.includes(email))throw Error("This email is already on your list.");if(current.senderEmails.length>=5)throw Error("You can add up to five additional emails.");return {...current,senderEmails:[...current.senderEmails,email]};});
}
export function recordNimiIntake(input:NimiIntake) {updateNimiPreferences(current=>({...current,intake:[input,...current.intake.filter(row=>row.id!==input.id)]}));}
export function fileNimiIntake(id:string,eventId:string) {
 const current=getNimiPreferences(),item=current.intake.find(row=>row.id===id);if(!item||item.status!=="pending")throw Error("This item has already been filed.");
 eventTransaction({...current,intake:current.intake.map(row=>row.id===id?{...row,status:"filed",eventId,destination:"notes"}:row)},eventId,event=>({...event,noteEntries:[...getEventNotes(event),{id:`nimi-intake:${id}`,title:item.title,body:item.detail,author:"You",createdAt:new Date().toISOString(),pinned:false,kind:"typed"}]}),"notes");
}

function activeEvent(id:string) { const event=getPlannerEventById(id);if(!event || event.cancelledAt || event.stage==="prospect") throw Error("Choose an active event.");return event; }
function eventTransaction(next:NimiPreferences, eventId:string, change:(event:PlannerEvent)=>PlannerEvent, area:EventArea="tasks") {
  const previous=getNimiPreferences();const event=activeEvent(eventId);if(getAreaAccess(event,"planner",area)!=="full")throw Error("Full access to this event area is required.");write(next);
  try { let found=false;updatePlannerEvent(eventId,event=>{found=true;return change(event);});if(!found)throw Error("This event is no longer available."); }
  catch(problem) { write(previous);throw problem; }
}
export function saveNimiReminder(input:Omit<NimiReminder,"taskId"> & {taskId?:string},now=new Date()) {
  const date=new Date(`${input.date}T${input.time}:00`);
  if(!input.title.trim() || !/^\d{4}-\d{2}-\d{2}$/.test(input.date) || !/^([01]\d|2[0-3]):[0-5]\d$/.test(input.time) || !Number.isFinite(date.getTime()) || date.getFullYear()!==Number(input.date.slice(0,4)) || date.getMonth()+1!==Number(input.date.slice(5,7)) || date.getDate()!==Number(input.date.slice(8,10))) throw Error("Add a reminder and choose a future date and time.");
  const current=getNimiPreferences(),previous=current.reminders.find(row=>row.id===input.id);
  if(previous && previous.eventId!==input.eventId)throw Error("Keep this reminder on its original event. Add a new reminder to use another event.");
  const timeZone=getPlannerProfile().timeZone||"Africa/Lagos";const scheduledFor=guestScheduledInstant(`${input.date}T${input.time}`,timeZone,now.getTime());
  const reminder:NimiReminder={...input,title:input.title.trim(),scheduledFor,timeZone,taskId:previous?.taskId || input.taskId || crypto.randomUUID()};
  eventTransaction({...current,reminders:[...current.reminders.filter(row=>row.id!==input.id),reminder]},input.eventId,event=>({ ...event,sections:{...event.sections,tasks:event.sections.tasks.some(task=>task.id===reminder.taskId)?event.sections.tasks.map(task=>task.id===reminder.taskId?{...task,title:reminder.title,dueDate:input.date}:task):[...event.sections.tasks,{id:reminder.taskId,title:reminder.title,dueDate:input.date,status:"todo",done:false,priority:"medium",clientVisible:false}]}}));
  return reminder;
}
export function saveNimiGroup(input:Omit<NimiGroup,"suggestions"> & {suggestions?:NimiSuggestion[]}) {
  if(input.name.trim().length<2 || !input.account.trim()) throw Error("Add the group name and the WhatsApp account it belongs to.");activeEvent(input.eventId);
  updateNimiPreferences(current=>{if(current.groups.some(group=>group.id!==input.id&&group.name.trim().toLowerCase()===input.name.trim().toLowerCase()&&group.account===input.account))throw Error("This group is already linked.");return {...current,groups:[...current.groups.filter(group=>group.id!==input.id),{...input,name:input.name.trim(),account:input.account.trim(),suggestions:input.suggestions ?? []}]};});
}
export function reviewNimiSuggestion(groupId:string,suggestionId:string,approve:boolean) {
  const current=getNimiPreferences(),group=current.groups.find(row=>row.id===groupId),suggestion=group?.suggestions.find(row=>row.id===suggestionId);
  if(!group || !suggestion || suggestion.status!=="pending") throw Error("This update has already been reviewed.");
  const next={...current,groups:current.groups.map(row=>row.id===groupId?{...row,suggestions:row.suggestions.map(item=>item.id===suggestionId?{...item,status:approve?"approved" as const:"dismissed" as const}:item)}:row)};
  if(!approve){write(next);return;}
  if(group.state!=="linked")throw Error("Resume this group before approving updates.");
  eventTransaction(next,group.eventId,event=>suggestion.kind==="task"?{...event,sections:{...event.sections,tasks:[...event.sections.tasks,{id:`nimi-group:${suggestion.id}`,title:suggestion.title,detail:suggestion.detail,status:"todo",done:false,clientVisible:false}]}}:{...event,noteEntries:[...getEventNotes(event),{id:`nimi-group:${suggestion.id}`,title:suggestion.title,body:suggestion.detail,author:`Nimi · ${group.name}`,createdAt:new Date().toISOString(),pinned:false,kind:"typed"}]},suggestion.kind==="task"?"tasks":"notes");
}
export function whatsappDeliveryState(settings:NimiPreferences["whatsapp"],phone:string,credits:number) {
  if(!settings.number || settings.number.replace(/\D/g,"")!==phone.replace(/\D/g,""))return "unconfirmed";
  if(settings.state==="on"&&credits<=0)return "credits";
  return settings.state;
}
export function nimiDate(value:string) { const date=new Date(value.length===10?`${value}T12:00:00`:value);return Number.isFinite(date.getTime())?new Intl.DateTimeFormat("en-GB",{day:"numeric",month:"short",year:"numeric"}).format(date):"Date not set"; }
export function nimiTime(value:string) { const date=new Date(`2000-01-01T${value}:00`);return Number.isFinite(date.getTime())?new Intl.DateTimeFormat("en-GB",{hour:"numeric",minute:"2-digit",hour12:true}).format(date).toUpperCase():value; }

/** Review fixtures are limited to the existing demo workspace, never a planner's own events. */
export function seedNimiReviewPreferences() {
  if(typeof window==="undefined" || process.env.NEXT_PUBLIC_BUSINESS_DEMO_CONTENT==="off" || businessViewer()!=="owner" || window.localStorage.getItem("nxtevnt.planner.business-demo-content.v1")!=="done")return;
  const events=getPlannerEvents().filter(event=>event.id.startsWith("business-demo:")&&!event.cancelledAt&&event.stage!=="prospect");if(!events.length)return;
  const existing=window.localStorage.getItem(key);
  if(existing!==null){try{const stored=JSON.parse(existing);if(!stored||typeof stored!=="object"||Object.hasOwn(stored,"intake"))return;const previous=getNimiPreferences();write({...previous,intake:demoNimiIntake(events)});}catch{/* Keep existing preferences if they cannot be migrated. */}return;}
  const state=defaultNimiPreferences();
  state.routines=[{id:"nimi-review:week",name:"My week",detail:"What is due, what is late and what needs me, in one round-up.",day:"Sunday",time:"19:00",channel:"Email",paused:false},{id:"nimi-review:payments",name:"Payments due this week",detail:"Vendor payments and client instalments due in the next seven days.",day:"Monday",time:"08:00",channel:"Email",paused:false}];
  state.ongoing=[{id:"nimi-review:generator",title:"Find a cheaper generator",detail:"Compare options with the same power and backup cover.",eventId:events[0].id,status:"Looking",paused:false},{id:"nimi-review:deadlines",title:"Keep an eye on approaching deadlines",detail:"Flag tasks due in the next seven days.",eventId:"",status:"Watching",paused:false}];
  state.facts=[{id:"nimi-review:fact1",text:"I work in naira · based in Lagos",source:"You told me",createdAt:"2026-11-12T12:00:00Z"},{id:"nimi-review:fact2",text:"I mostly plan traditional weddings, 300–500 guests",source:"From your first event · kept",createdAt:"2026-11-12T12:00:00Z"},{id:"nimi-review:fact3",text:"My fee is 10% · always a Planning & coordination line",source:"You told me",createdAt:"2026-11-14T12:00:00Z"},{id:"nimi-review:fact4",text:"Always use my own decorator · ask before changing a client’s agreed budget",source:"You told me",createdAt:"2026-11-14T12:00:00Z"}];
  state.intake=demoNimiIntake(events);
  state.reminders=events.flatMap(event=>event.sections.tasks.filter(task=>taskStatus(task)!=="completed").map(task=>({event,task}))).slice(0,7).map(({event,task},index)=>{const date=new Date();date.setDate(date.getDate()+index+1);return{id:`nimi-review:reminder-${index}`,title:task.title,eventId:event.id,date:date.toLocaleDateString("sv-SE"),time:"09:00",taskId:task.id,paused:false};});
  state.groups=events.slice(0,2).map((event,index)=>({id:`nimi-review:group-${index}`,name:`${event.name.split(" — ")[0]} · ${index?"Client chat":"Planning team"}`,account:"Planning business · +234 803 555 0123",eventId:event.id,state:"linked",suggestions:(index?[{title:"Confirm the final colours",detail:"The client has asked for ivory with warm gold accents.",kind:"note" as const}]:[{title:"Venue deposit receipt shared",detail:"The venue receipt was shared in the group. Confirm the payment before recording it in the budget.",kind:"note" as const},{title:"Confirm the supplier's arrival time",detail:"The crew asked the planner to confirm access with the venue.",kind:"task" as const},{title:"Stage styling direction",detail:"Keep the stage uncluttered, with warm lighting and ivory florals.",kind:"note" as const}]).map((item,i)=>({...item,id:`nimi-review:suggestion-${index}-${i}`,status:"pending",createdAt:new Date().toISOString()}))}));
  write(state);
}

function demoNimiIntake(events:PlannerEvent[]):NimiIntake[] { return [{title:"Quote from the caterer",detail:"Catering quote received. Check the inclusions and deposit with the vendor before booking.",source:"Email",status:"pending"},{title:"Guest list, bride’s side",detail:"Family guest list shared for review.",source:"Google Sheet",status:"filed",eventId:events[0].id,destination:"guests"},{title:"Receipt for the hall deposit",detail:"Venue deposit receipt shared for filing.",source:"Email",status:"filed",eventId:events[0].id,destination:"files"},{title:"Updated lighting quote",detail:"Lighting quote updated. Confirm the package before adding it to the budget.",source:"Email",status:"pending"},{title:"Team contact list",detail:"Team contact sheet ready for review.",source:"Google Sheet",status:"pending"},{title:"Reception floor plan",detail:"Updated reception floor plan.",source:"Email",status:"pending"},{title:"Vendor arrival notes",detail:"Supplier access opens at 9 AM. Confirm with the venue.",source:"Email",status:"pending"}].map((item,index)=>({...item,id:`nimi-review:intake-${index}`,receivedAt:new Date(Date.now()-index*3*86400000).toISOString()} as NimiIntake)); }
