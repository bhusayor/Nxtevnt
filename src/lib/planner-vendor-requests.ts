"use client";
import { useSyncExternalStore } from "react";
import { getPlannerEventById } from "./planner-events";
import { budgetToday, getEventBudgetContext, importBudgetData } from "./planner-budget";
import type { SavedVendor } from "./planner-business-workspace";
import { eligibleVendorEvent, vendorServiceGroups } from "./vendor-services";
import { attachQuoteItem, quoteGroupForService } from "./quote-budget-item";
import { vendorReplyStorageKey, type PlannerVendorReply } from "./planner-vendor-replies";
export type VendorRequestMethod = "in-app" | "email" | "sms";
export type VendorQuoteRequest = { id: string; vendorId: string; vendor: string; eventId: string; eventName: string; eventDate: string; currency: string; services: string[]; notes: string; methods: VendorRequestMethod[]; createdAt: string; budgetItemId?: string; phone?: string; email?: string };
export const vendorRequestKey = "nxtevnt.planner.vendor-requests.v1";
const changed = "nxtevnt:vendor-requests-changed", empty: VendorQuoteRequest[] = [];
let raw: string | null | undefined, cached = empty;
export function readVendorRequests() {
  if (typeof window === "undefined") return empty;
  let value: string | null; try { value = window.localStorage.getItem(vendorRequestKey); } catch { return empty; }
  if (value === raw) return cached; raw = value;
  try { const parsed = JSON.parse(value || "[]"); cached = Array.isArray(parsed) ? parsed.filter((item): item is VendorQuoteRequest => item && ["id", "vendorId", "vendor", "eventId", "eventName", "eventDate", "currency", "notes", "createdAt"].every(key => typeof item[key] === "string") && Array.isArray(item.services) && item.services.every((service: unknown) => typeof service === "string") && Array.isArray(item.methods)) : empty; } catch { cached = empty; }
  return cached;
}
function subscribe(callback: () => void) { window.addEventListener(changed, callback); window.addEventListener("storage", callback); return () => { window.removeEventListener(changed, callback); window.removeEventListener("storage", callback); }; }
export function useVendorRequests() { return useSyncExternalStore(subscribe, readVendorRequests, () => empty); }
export function vendorEmailAvailable(email: string) { return /^\S+@\S+\.\S+$/.test(email) && !/@[^@]*\.(example|test|invalid)$/i.test(email); }
export function createVendorRequest(vendor: SavedVendor, draft: { id: string; eventId: string; services: string[]; notes: string; methods: VendorRequestMethod[]; budgetItemId?: string; createBudgetItem?: boolean }) {
  const stored = window.localStorage.getItem(vendorRequestKey);
  if (stored) { const parsed: unknown = JSON.parse(stored); if (!Array.isArray(parsed) || parsed.length !== readVendorRequests().length) throw Error("Existing quote requests could not be read. Nothing was replaced."); }
  const current = readVendorRequests(), existing = current.find(request => request.id === draft.id);
  if (existing) { if (existing.vendorId !== vendor.id || existing.eventId !== draft.eventId) throw Error("This request reference is already in use."); return existing; }
  const event = getPlannerEventById(draft.eventId);
  if (!event || !eligibleVendorEvent(event, budgetToday())) throw Error("Choose an upcoming active event. Leads must be converted first.");
  const allowed = vendorServiceGroups(vendor.categories).flatMap(group => group.services), services = [...new Set(draft.services.map(service => service.trim()))];
  if (!draft.id || !vendor.id || !services.length || services.some(service => !allowed.includes(service))) throw Error("Choose at least one service for this vendor.");
  if (draft.notes.length > 3000) throw Error("Keep additional notes to 3,000 characters.");
  const methods = [...new Set(draft.methods)];
  if (!methods.length || methods.some(method => !["in-app", "email", "sms"].includes(method))) throw Error("Choose a notification method.");
  if (methods.includes("email") && !vendorEmailAvailable(vendor.email)) throw Error("Add a valid vendor email before choosing email notifications.");
  if (methods.includes("sms") && !/^\+?\d{7,15}$/.test(vendor.phone.replace(/[\s()-]/g, ""))) throw Error("Add a valid vendor number before choosing SMS notifications.");
  if (draft.budgetItemId && !getEventBudgetContext(event).items.some(item => item.id === draft.budgetItemId && item.status !== "cancelled")) throw Error("Choose a budget item from this event.");
  const planned = draft.createBudgetItem ? attachQuoteItem(event, {
    itemId: "new", service: services[0], name: services.join(" · ").slice(0, 120), groupName: quoteGroupForService(services[0]), budget: "",
  }, `quote-request-item:${draft.id}`) : undefined;
  const request: VendorQuoteRequest = {
    id: draft.id, vendorId: vendor.id, vendor: vendor.name, eventId: event.id, eventName: event.name,
    eventDate: event.date, currency: event.currency || "NGN", services, notes: draft.notes.trim(), methods,
    budgetItemId: planned?.id ?? draft.budgetItemId, phone: vendor.phone, email: vendor.email, createdAt: new Date().toISOString(),
  };
  window.localStorage.setItem(vendorRequestKey, JSON.stringify([...current, request]));
  try {
    if (planned) importBudgetData(planned.groups, planned.items);
  } catch (error) {
    if (stored === null) window.localStorage.removeItem(vendorRequestKey);
    else window.localStorage.setItem(vendorRequestKey, stored);
    throw error;
  }
  raw = undefined; window.dispatchEvent(new Event(changed));
  return request;
}
/** Vendor-side prototype reply; no email/SMS delivery is simulated. */
export function replyToVendorRequest(requestId: string, amount: number, message: string, revisionId?: string) {
  const request = readVendorRequests().find(row => row.id === requestId), event = request && getPlannerEventById(request.eventId);
  if (!request || !event || !eligibleVendorEvent(event, budgetToday())) throw Error("This event request is no longer active.");
  if (request.currency !== (event.currency || "NGN")) throw Error("The event currency changed. Ask the planner to review the request.");
  if (!Number.isFinite(amount) || amount <= 0 || !Number.isSafeInteger(Math.round(amount * 100)) || Math.abs(amount * 100 - Math.round(amount * 100)) > .001 || !message.trim() || message.length > 3000) throw Error("Enter a positive quoted amount and a message of up to 3,000 characters.");
  const existingRaw = window.localStorage.getItem(vendorReplyStorageKey), replies: PlannerVendorReply[] = JSON.parse(existingRaw || "[]");
  if (!Array.isArray(replies)) throw Error("Existing replies could not be read.");
  const conversation = replies.filter(reply => reply.requestId === requestId || reply.id === `vendor-request-reply:${requestId}`);
  const id = revisionId ? `vendor-request-reply:${requestId}:${revisionId}` : `vendor-request-reply:${requestId}`;
  const existing = revisionId ? conversation.find(reply => reply.id === id) : conversation[0];
  if (existing) return existing;
  if (revisionId && (!conversation.length || conversation.some(reply => reply.decision))) throw Error("This quote conversation is closed.");
  const reply: PlannerVendorReply = { id, requestId, eventId: event.id, vendor: request.vendor, subject: request.services.join(" · "), message: message.trim(), originalRequest: request.notes, requestedService: request.services.join(", "), requestedEventDate: request.eventDate, quotedAmount: amount, quotedCurrency: request.currency, phone: request.phone, email: request.email, acceptedRequest: true, receivedVia: "in-app", status: "unread", createdAt: new Date().toISOString() };
  window.localStorage.setItem(vendorReplyStorageKey, JSON.stringify([...replies, reply])); window.dispatchEvent(new Event("nxtevnt:vendor-replies-changed")); return reply;
}
