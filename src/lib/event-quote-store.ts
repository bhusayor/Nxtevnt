"use client";

import { useSyncExternalStore } from "react";
import { budgetToday, getEventBudgetContext, saveQuoteBudgetItem, formatBudgetMoney, type BudgetGroup, type BudgetItem } from "./planner-budget";
import { getPlannerEventById, type PlannerEvent } from "./planner-events";
import { readBusinessWorkspace } from "./planner-business-workspace";
import { readVendorRequests } from "./planner-vendor-requests";
import { readVendorReplies, respondToVendorReply, type PlannerVendorReply } from "./planner-vendor-replies";
import { attachQuoteItem, type QuoteItemChoice } from "./quote-budget-item";
import { vendorQuoteBudgetChange, type VendorQuoteDestination } from "./vendor-quote-budget";
import { assembleEventQuotes, isArchivedQuote, quoteValue, replyQuoteId, type EventQuote, type QuoteEntry, type QuotePrice, type SavedQuote } from "./event-quotes";

import { eventQuoteSamples, sampleQuotePrefix, visibleQuoteExamples, workingExampleItemId } from "./event-quote-samples";

const key = "nxtevnt.planner.event-quotes.v1";
const changed = "nxtevnt:event-quotes-changed";
const empty: readonly SavedQuote[] = [];
let raw: string | null | undefined, snapshot = empty;

function readQuotes() {
  if (typeof window === "undefined") return empty;
  let next: string | null;
  try { next = window.localStorage.getItem(key); } catch { return empty; }
  if (raw === next) return snapshot;
  raw = next;
  try {
    const parsed: unknown = JSON.parse(next || "[]");
    snapshot = Array.isArray(parsed) ? parsed.filter(row => row && typeof row.id === "string" && typeof row.eventId === "string" && Array.isArray(row.entries)) : empty;
  } catch { snapshot = empty; }
  return snapshot;
}

function writeQuotes(rows: readonly SavedQuote[]) {
  window.localStorage.setItem(key, JSON.stringify(rows));
  window.dispatchEvent(new Event(changed));
}

function subscribe(notify: () => void) {
  window.addEventListener(changed, notify);
  window.addEventListener("storage", notify);
  return () => {
    window.removeEventListener(changed, notify);
    window.removeEventListener("storage", notify);
  };
}

export function useSavedEventQuotes() { return useSyncExternalStore(subscribe, readQuotes, () => empty); }

function saveQuoteRecords(eventId: string, updates: ReadonlyMap<string, (current: SavedQuote) => SavedQuote>) {
  const rows = readQuotes();
  const previous = rows.filter(row => row.eventId === eventId && updates.has(row.id));
  const replacements = Array.from(updates, ([id, update]) => update(previous.find(row => row.id === id) ?? { id, eventId, entries: [] }));
  writeQuotes([...rows.filter(row => !previous.includes(row)), ...replacements]);
  return (verifyOnly = false) => {
    const latest = readQuotes();
    const changed = latest.filter(row => row.eventId === eventId && updates.has(row.id));
    if (replacements.some(next => JSON.stringify(changed.find(row => row.id === next.id)) !== JSON.stringify(next))) {
      throw Error("A quote was updated. The previous version can’t be restored here.");
    }
    if (!verifyOnly) writeQuotes([...latest.filter(row => !changed.includes(row)), ...previous]);
  };
}

export function saveEventQuote(eventId: string, id: string, update: (current: SavedQuote) => SavedQuote) {
  return saveQuoteRecords(eventId, new Map([[id, update]]));
}

export type QuoteStatusAction = "shortlist" | "decline" | "archive" | "close" | "restore";

export function confirmQuoteStatus(eventId: string, expected: EventQuote, action: QuoteStatusAction) {
  const current = checkCurrentQuote(eventId, expected);
  if (current.status === "booked" || (action === "restore" ? !isArchivedQuote(current) : isArchivedQuote(current))
    || (action === "close" && !current.waitingSince)) throw Error("This action is unavailable for the current quote.");
  const now = new Date().toISOString();
  const keepQuote = action === "close" && Boolean(current.price);
  const statuses = { shortlist: current.status === "shortlisted" ? undefined : "shortlisted", decline: "declined", archive: "archived", close: "closed", restore: undefined } as const;
  return saveEventQuote(eventId, current.id, record => ({
    ...record, itemId: current.item?.id ?? record.itemId, status: keepQuote ? record.status : statuses[action], updatedAt: now,
    restoredAt: action === "restore" ? now : record.restoredAt,
    entries: keepQuote ? [...record.entries, { id: crypto.randomUUID(), kind: "closed", at: now, body: "" }] : record.entries,
  }));
}

export function validateQuotePrice(price: QuotePrice, currency: string) {
  const money = (value: number) => value >= 0 && Number.isSafeInteger(Math.round(value * 100)) && Math.abs(value * 100 - Math.round(value * 100)) < .001;
  if (!money(price.amount) || price.amount <= 0) throw Error("Enter a quote amount above zero with up to two decimal places.");
  if (price.deposit !== undefined && (!money(price.deposit) || price.deposit > (price.depositUnit === "percent" ? 100 : price.amount))) {
    throw Error(price.depositUnit === "percent" ? "Enter a deposit percentage between zero and 100." : "Enter a deposit between zero and the quoted amount.");
  }
  if (price.rate !== undefined && (!Number.isFinite(price.rate) || price.rate <= 0 || !quoteValue(price, currency))) throw Error("Enter a valid conversion rate.");
}

export function saveQuoteWithItem(event: PlannerEvent, id: string, choice: QuoteItemChoice, update: (current: SavedQuote) => SavedQuote, expected?: EventQuote) {
  const live = getPlannerEventById(event.id);
  if (!live || live.currency !== event.currency) throw Error("The event budget changed. Reopen the quote form and try again.");
  if (expected) checkCurrentQuote(event.id, expected);
  const destination = attachQuoteItem(live, choice, `quote-item:${expected && choice.itemId === "new" ? crypto.randomUUID() : id}`);
  const undo = saveEventQuote(event.id, id, current => ({ ...update(current), itemId: destination.id }));
  let undoBudget: ReturnType<typeof saveQuoteBudgetItem> | undefined;
  try {
    if (destination.items[0]) undoBudget = saveQuoteBudgetItem(live, undefined, destination.items[0], destination.groups);
  } catch (error) { undo(); throw error; }
  return () => {
    undo(true);
    undoBudget?.(true);
    undo();
    undoBudget?.();
  };
}

function quoteContext(eventId: string, originalReply?: PlannerVendorReply) {
  const event = getPlannerEventById(eventId);
  if (!event || event.cancelledAt || event.stage === "prospect") throw Error("This event is unavailable for quote updates.");
  const { groups, items } = getEventBudgetContext(event);
  const phones = new Map(readBusinessWorkspace().vendors.map(vendor => [vendor.name.trim().toLowerCase(), vendor.phone]));
  const replies = readVendorReplies();
  const history = originalReply && !replies.some(reply => reply.id === originalReply.id) ? [...replies, originalReply] : replies;
  const quotes = assembleEventQuotes(event, items, readQuotes(), readVendorRequests(), history, budgetToday(), phones);
  return { event, groups, items, quotes };
}

function checkCurrentQuote(eventId: string, expected: EventQuote, quotes = quoteContext(eventId).quotes) {
  const current = quotes.find(quote => quote.id === expected.id);
  if (!current || current.status !== expected.status || current.lastActivity !== expected.lastActivity
    || current.item?.id !== expected.item?.id || current.vendor !== expected.vendor
    || JSON.stringify(current.entries) !== JSON.stringify(expected.entries)) {
    throw Error("This quote has changed. Reopen it to review the latest details.");
  }
  return current;
}

export function addEventQuoteEntry(event: PlannerEvent, expected: EventQuote, entry: QuoteEntry) {
  const { event: live, quotes } = quoteContext(event.id);
  const current = quotes.find(quote => quote.id === expected.id);
  if (!current || isArchivedQuote(current) || (current.status === "booked" && entry.kind !== "note")) {
    throw Error("This quote has changed. Reopen its history before adding an update.");
  }
  if (entry.price && (live.currency !== event.currency || current.item?.id !== expected.item?.id || JSON.stringify(current.price) !== JSON.stringify(expected.price))) {
    throw Error("The price or budget item changed. Reopen this quote to review it before saving.");
  }
  if (entry.kind !== "note") checkCurrentQuote(event.id, expected, quotes);
  return saveEventQuote(event.id, expected.id, saved => ({
    ...saved, updatedAt: entry.at, entries: [...saved.entries, entry],
  }));
}

function checkReplacement(item: BudgetItem | undefined, vendor: string, replace: boolean) {
  if (item?.vendorStatus !== "booked") return;
  if (!replace) throw Error("Confirm that you want to replace the existing booking.");
  if (item.vendor.toLowerCase().trim() !== vendor.toLowerCase().trim()
      && (item.invoiced > 0 || item.paid > 0 || Boolean(item.payments?.length) || item.installments.length || item.paymentDate)) {
    throw Error("This item has invoices or payments for the booked vendor. Create a separate budget item to keep those records with the original booking.");
  }
}

export function bookEventQuote(eventId: string, quoteId: string, expectedItem: BudgetItem, expectedPrice: QuotePrice, replace: boolean) {
  const { event, groups, items, quotes } = quoteContext(eventId);
  const quote = quotes.find(row => row.id === quoteId);
  if (!quote || !quote.item || !quote.price || isArchivedQuote(quote) || quote.status === "booked") throw Error("This quote is unavailable for booking.");
  const item = quote.item;
  if (JSON.stringify(item) !== JSON.stringify(expectedItem) || JSON.stringify(quote.price) !== JSON.stringify(expectedPrice)) throw Error("The quote or budget changed. Review the latest amounts first.");
  if (quote.price.validUntil && quote.price.validUntil < budgetToday()) throw Error("Ask for a fresh price before booking this expired quote.");
  const currency = event.currency || "NGN", amount = quoteValue(quote.price, currency);
  if (amount === undefined) throw Error("Add a conversion rate to book this quote.");
  checkReplacement(item, quote.vendor, replace);
  const now = new Date().toISOString();
  const source = quote.reply && !quote.reply.decision ? quote.reply : undefined;
  const change = vendorQuoteBudgetChange({
    id: source?.id ?? quote.id, eventId, vendor: quote.vendor, subject: item.name, message: "", createdAt: now, status: "read",
    phone: quote.phone, email: quote.email, quotedCurrency: currency, attachments: quote.price.attachments,
  }, event, groups, items, { groupId: item.groupId, groupName: "", itemId: item.id, itemName: "", amount }, now);
  return commitQuoteBooking(event, quote, quotes, item, change.items[0], change.groups, now, source);
}

export function bookVendorReplyQuote(reply: PlannerVendorReply, destination: VendorQuoteDestination, replace: boolean) {
  const { event, groups, items, quotes } = quoteContext(reply.eventId, reply);
  const quote = quotes.find(row => row.id === replyQuoteId(reply));
  if (!quote?.reply || quote.reply.id !== reply.id || quote.reply.decision || isArchivedQuote(quote) || quote.status === "booked") {
    throw Error("This reply has changed. Open the event quote to review its latest details.");
  }
  const currency = event.currency || "NGN";
  if (quote.price?.validUntil && quote.price.validUntil < budgetToday()) throw Error("Ask for a fresh price before booking this expired quote.");
  const currentAmount = quoteValue(quote.price, currency);
  if (quote.price && currentAmount === undefined) throw Error("Open the event quote to add a conversion rate before booking.");
  if (currentAmount !== undefined && destination.amount !== currentAmount && currentAmount !== reply.quotedAmount) {
    throw Error("A newer price is on the event quote. Open it to review and book that price.");
  }
  const price = destination.amount === currentAmount ? undefined : { amount: destination.amount, currency, attachments: quote.price?.attachments };
  if (price) validateQuotePrice(price, currency);
  const expected = items.find(item => item.id === destination.itemId);
  if (expected?.status === "cancelled") throw Error("Choose an active budget item.");
  checkReplacement(expected, quote.vendor, replace);
  const now = new Date().toISOString();
  const change = vendorQuoteBudgetChange({ ...quote.reply, vendor: quote.vendor, phone: quote.phone, email: quote.email,
    quotedCurrency: currency, attachments: quote.price?.attachments ?? quote.reply.attachments,
  }, event, groups, items, destination, now);
  return commitQuoteBooking(event, quote, quotes, expected, change.items[0], change.groups, now, quote.reply, price);
}

function commitQuoteBooking(event: PlannerEvent, quote: EventQuote, quotes: EventQuote[], expected: BudgetItem | undefined, item: BudgetItem,
  groups: BudgetGroup[], now: string, source?: PlannerVendorReply, price?: QuotePrice) {
  const currency = event.currency || "NGN";
  const undoBudget = saveQuoteBudgetItem(event, expected, item, groups);
  let undoQuote: ((verifyOnly?: boolean) => void) | undefined;
  let undoReply: ((verifyOnly?: boolean) => void) | undefined;
  try {
    const updates = new Map<string, (current: SavedQuote) => SavedQuote>();
    updates.set(quote.id, current => ({
      ...current, itemId: item.id, status: "booked", updatedAt: now, restoredAt: undefined,
      entries: price ? [...current.entries, { id: crypto.randomUUID(), at: now, kind: "reply", body: "Price recorded at booking.", price }] : current.entries,
    }));
    for (const other of quotes.filter(row => row.id !== quote.id && row.item?.id === item.id && !isArchivedQuote(row))) {
      updates.set(other.id, current => ({ ...current, itemId: item.id, status: "not-chosen", updatedAt: now, restoredAt: undefined }));
    }
    undoQuote = saveQuoteRecords(event.id, updates);
    if (source) undoReply = respondToVendorReply(source, "accepted", `Your quote for ${event.name} was accepted. You are booked for ${item.name} at ${formatBudgetMoney(item.budgeted, currency)}.`);
  } catch (error) {
    undoQuote?.();
    undoBudget();
    throw error;
  }
  return () => {
    undoBudget(true);
    undoQuote?.(true);
    undoReply?.(true);
    undoReply?.();
    undoQuote?.();
    undoBudget();
  };
}

/** Record only requests the planner confirms sending herself; never delivers a message. */
export function recordBudgetQuoteRequests(event:PlannerEvent,item:BudgetItem,recipients:readonly {id:string;name:string;phone:string;message:string}[],replyBy:string,batchId:string) {
 const live=getPlannerEventById(event.id);
 if(!live||live.cancelledAt||live.stage==="prospect"||(live.currency||"NGN")!==item.currency)throw Error("This event changed. Reopen the request and try again.");
 if(item.status==="cancelled")throw Error("This budget item is cancelled.");
 if(item.vendorStatus==="booked")throw Error("This item is already booked. Create a separate item to request another quote.");
 if(!recipients.length||recipients.length>30||new Set(recipients.map(row=>row.id)).size!==recipients.length||new Set(recipients.map(row=>row.name.trim().toLowerCase())).size!==recipients.length)throw Error("Choose up to 30 different vendors.");
 if(!batchId||recipients.some(row=>!row.id||!row.name.trim()||row.name.length>100||!row.message.trim()||row.message.length>80000))throw Error("Check the vendor names and request message.");
 if(replyBy&&(!/^\d{4}-\d{2}-\d{2}$/.test(replyBy)||!Number.isFinite(Date.parse(replyBy))||replyBy<budgetToday()))throw Error("Choose today or a future reply date.");
 const stored=window.localStorage.getItem(key);
 if(stored){let parsed:unknown;try{parsed=JSON.parse(stored);}catch{throw Error("Existing quotes could not be read. Nothing was changed.");}if(!Array.isArray(parsed)||parsed.length!==readQuotes().length)throw Error("Existing quotes could not be read. Nothing was changed.");}
 const at=new Date().toISOString(), records=readQuotes();
 const ids=recipients.map(row=>`manual-request:${batchId}:${row.id}`);
 if(records.some(row=>ids.includes(row.id)))throw Error("These requests have already been recorded.");
 const undoBudget=saveQuoteBudgetItem(live,item,{...item,vendorStatus:"sourcing"});
 let undoQuotes:ReturnType<typeof saveQuoteRecords>;
 try { undoQuotes=saveQuoteRecords(event.id,new Map(recipients.map((recipient,index)=>[ids[index],()=>({id:ids[index],eventId:event.id,itemId:item.id,vendor:recipient.name.trim(),phone:recipient.phone.trim(),email:"",replyBy,updatedAt:at,entries:[{id:crypto.randomUUID(),kind:"asked" as const,at,body:recipient.message,channel:"WhatsApp" as const}]} )]))); }
 catch(error){undoBudget();throw error;}
 return ()=>{undoBudget(true);undoQuotes(true);undoQuotes();undoBudget();};
}

/** Turn an example into working event quotes only when an action is confirmed. */
export function applyQuoteExampleAction(event:PlannerEvent,expected:EventQuote,perform:(quote:EventQuote)=>()=>void) {
 if(!expected.id.startsWith(sampleQuotePrefix))return perform(expected);
 const {event:live}=quoteContext(event.id),data=eventQuoteSamples(event.id,budgetToday());
 const source=data.quotes.find(quote=>quote.id===expected.id);
 if(!source?.item||JSON.stringify(source.entries)!==JSON.stringify(expected.entries))throw Error("Reopen this example to review its latest details.");
 const itemId=workingExampleItemId(event.id,source.item.id),groupId=`example-group:${event.id}:${source.item.groupId}`;
 const existing=quoteContext(event.id).quotes.find(quote=>quote.id===`example-quote:${event.id}:${expected.id.slice(sampleQuotePrefix.length)}`);
 if(existing)throw Error("This quote has changed. Reopen it to review the latest details.");
 const context=getEventBudgetContext(live);
 if(!visibleQuoteExamples(data,context.items,context.groups).items.some(item=>item.id===source.item!.id))throw Error("Use the existing budget item for this service instead of adding another example.");
 const group=data.groups.find(group=>group.id===source.item!.groupId)!;
 const related=data.quotes.filter(quote=>quote.item?.id===source.item!.id);
 const quoteId=(id:string)=>`example-quote:${event.id}:${id.slice(sampleQuotePrefix.length)}`;
 const currency=live.currency||"NGN",budgeted=currency===source.item.currency?source.item.budgeted:0;
 const item:BudgetItem={...source.item,id:itemId,groupId,eventId:event.id,currency,budgeted,pricedAs:"flat-fee",quantity:1,unitPrice:budgeted,sourceVendorReplyId:source.item.sourceVendorReplyId?quoteId(source.item.sourceVendorReplyId):undefined};
 const undoBudget=saveQuoteBudgetItem(live,undefined,item,[{...group,id:groupId,eventId:event.id,currency}]);
 let undoQuotes:ReturnType<typeof saveQuoteRecords>|undefined,undoAction:(()=>void)|undefined;
 try {
  undoQuotes=saveQuoteRecords(event.id,new Map(related.map(quote=>[quoteId(quote.id),()=>({id:quoteId(quote.id),eventId:event.id,itemId,vendor:quote.vendor,phone:quote.phone,email:quote.email,status:quote.status,entries:quote.entries,updatedAt:quote.updatedAt})])));
  const working=quoteContext(event.id).quotes.find(quote=>quote.id===quoteId(expected.id));
  if(!working)throw Error("The quote could not be opened. Please try again.");
  undoAction=perform(working);
 }catch(error){undoQuotes?.();undoBudget();throw error;}
 const ids=new Set(related.map(quote=>quoteId(quote.id)));
 const snapshot=()=>JSON.stringify({item:getEventBudgetContext(live).items.find(item=>item.id===itemId),quotes:readQuotes().filter(quote=>quote.eventId===event.id&&ids.has(quote.id))});
 const after=snapshot();
 return ()=>{if(snapshot()!==after)throw Error("These quotes changed after this action. Reopen them before undoing.");undoAction?.();undoQuotes?.();undoBudget();};
}
