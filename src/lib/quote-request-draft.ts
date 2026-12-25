import { formatBudgetMoney } from "./planner-budget";
import { formatShortEventDate, type PlannerEvent } from "./planner-events";
import type { SavedVendor } from "./planner-business-workspace";
import type { PlannerVendorReply } from "./planner-vendor-replies";
import type { BudgetItem } from "./planner-budget";

export type QuoteRecipient = { id:string; name:string; phone:string };
export type QuoteRequestScope = { item:string; eventType:string; date:string; city:string; guests:string; notes:string; replyBy:string; shareClient:boolean; shareBudget:boolean };
export type QuoteRequestBrief = { id:string; vendor:string; planner:string; plannerPhone:string; item:string; eventType:string; date:string; city:string; guests:string; notes:string; replyBy:string; client?:string; budget?:string };
export function initialQuoteRequest(event:PlannerEvent,item:BudgetItem):QuoteRequestScope { return {item:item.name,eventType:event.type||"Event",date:event.date,city:event.city||event.location||"",guests:event.guestCount?String(event.guestCount):"",notes:"",replyBy:"",shareClient:false,shareBudget:false}; }
export function quoteRequestBrief(event:PlannerEvent,item:BudgetItem,scope:QuoteRequestScope,vendor:QuoteRecipient,planner:string,plannerPhone:string,id:string):QuoteRequestBrief {
 return {id,vendor:vendor.name,planner,plannerPhone,item:scope.item.trim(),eventType:scope.eventType.trim(),date:scope.date,city:scope.city.trim(),guests:scope.guests.trim(),notes:scope.notes.trim(),replyBy:scope.replyBy,...(scope.shareClient&&event.clientName?{client:event.clientName}:{}),...(scope.shareBudget?{budget:formatBudgetMoney(item.budgeted,item.currency)}:{})};
}
export function quoteRequestMessage(brief:QuoteRequestBrief,link?:string) {
 const facts=[brief.eventType,brief.city&&`in ${brief.city}`,brief.date&&`on ${formatShortEventDate(brief.date)}`,brief.guests&&`for about ${brief.guests} guests`].filter(Boolean).join(" ");
 return [`Hello ${brief.vendor}, this is ${brief.planner}.`,`I’m planning ${facts}. Could you send me a quote for ${brief.item}?`,brief.client&&`Client: ${brief.client}.`,brief.budget&&`Item budget: ${brief.budget}.`,brief.notes,brief.replyBy&&`Please reply by ${formatShortEventDate(brief.replyBy)}.`,link&&`Request details: ${link}`,"Please reply with your price and what it includes. Thank you."].filter(Boolean).join("\n\n");
}
export function quoteRequestHref(origin:string,brief:QuoteRequestBrief) { return `${origin}/quote-request#${encodeURIComponent(JSON.stringify(brief))}`; }
export function readQuoteRequestBrief(hash:string):QuoteRequestBrief|undefined { try { if(hash.length>64000)return;const value=JSON.parse(decodeURIComponent(hash.replace(/^#/,"")));const keys=["id","vendor","planner","plannerPhone","item","eventType","date","city","guests","notes","replyBy"];if(!value||keys.some(key=>typeof value[key]!=="string"||value[key].length>3000)||!value.item.trim()||!value.planner.trim()||["client","budget"].some(key=>value[key]!==undefined&&(typeof value[key]!=="string"||value[key].length>300)))return;if(["date","replyBy"].some(key=>value[key]&&(!/^\d{4}-\d{2}-\d{2}$/.test(value[key])||!Number.isFinite(Date.parse(value[key]))||new Date(value[key]).toISOString().slice(0,10)!==value[key])))return;return Object.fromEntries([...keys,"client","budget"].filter(key=>value[key]!==undefined).map(key=>[key,value[key]])) as QuoteRequestBrief;}catch{return;} }
export function whatsappNumber(phone:string) { const value=phone.trim().replace(/[\s().-]/g,"").replace(/^00/,"+").replace(/^0(?=\d{10}$)/,"+234");return /^\+?\d{7,15}$/.test(value)?value.replace(/^\+/,""):undefined; }

// Reuse the vendor’s saved contact across the directory, budgets and previous replies.
export function quoteRecipient(vendor: Pick<SavedVendor, "id" | "name" | "phone" | "directoryProfileId">, items: readonly BudgetItem[], replies: readonly PlannerVendorReply[], directory: readonly SavedVendor[]): QuoteRecipient {
 const key=vendor.name.trim().toLowerCase();
 const matching=items.filter(item=>item.vendor.trim().toLowerCase()===key);
 const profile=directory.find(row=>row.id===(vendor.directoryProfileId||vendor.id)||row.name.trim().toLowerCase()===key);
 const numbers=[vendor.phone,...matching.flatMap(item=>[item.vendorContact?.whatsapp,item.vendorContact?.phone]),...replies.filter(row=>row.vendor.trim().toLowerCase()===key).map(row=>row.phone),profile?.phone];
 return {id:vendor.id,name:vendor.name,phone:numbers.find(number=>number&&whatsappNumber(number))||""};
}
