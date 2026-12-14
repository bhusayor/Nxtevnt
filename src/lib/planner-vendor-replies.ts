"use client";

import { useSyncExternalStore } from "react";
import type { BudgetAttachment } from "./planner-budget";
import { vendorContactLinks } from "./budget-vendor-contact";

export const vendorMessageChannels = ["Email", "WhatsApp", "SMS"] as const;
export type VendorMessageChannel = typeof vendorMessageChannels[number];

export function vendorMessageLinks({ email, phone, whatsapp }: { email: string; phone: string; whatsapp: string }, body = "", subject = "") {
  const contact = vendorContactLinks({ name: "", email, phone, whatsapp });
  const message = encodeURIComponent(body);
  return {
    Email: /^[^\s@,;:?&#]+@[^\s@,;:?&#]+\.[^\s@,;:?&#]+$/.test(email) ? `mailto:${encodeURIComponent(email)}?subject=${encodeURIComponent(subject)}&body=${message}` : null,
    WhatsApp: contact.whatsapp ? `${contact.whatsapp}?text=${message}` : null,
    SMS: contact.call ? `sms:${contact.call.slice(4)}?body=${message}` : null,
  };
}

export type PlannerVendorReply = {
  requestId?: string; quotedCurrency?: string;
  id: string; eventId: string; vendor: string; subject: string; message: string; createdAt: string; status: "unread" | "read";
  category?: string; receivedVia?: string; requestedEventDate?: string; requestedService?: string; originalRequest?: string;
  acceptedRequest?: boolean; quotedAmount?: number; attachments?: BudgetAttachment[]; email?: string; phone?: string;
  decision?: "accepted" | "declined";
  plannerMessages?: { id: string; body: string; createdAt: string; kind: "accepted" | "declined" | "message"; channels?: VendorMessageChannel[] }[];
};
export const vendorReplyStorageKey = "nxtevnt.planner.vendor-replies.v1";
const changed = "nxtevnt:vendor-replies-changed", empty: readonly PlannerVendorReply[] = [];
let raw: string | null | undefined, cached = empty;
export function readVendorReplies() {
  if (typeof window === "undefined") return empty;
  let value: string | null; try { value = window.localStorage.getItem(vendorReplyStorageKey); } catch { return empty; }
  if (value === raw) return cached; raw = value;
  try { const parsed = JSON.parse(value || "[]"); cached = Array.isArray(parsed) ? parsed.filter((item): item is PlannerVendorReply => item && ["id", "eventId", "vendor", "subject", "message", "createdAt"].every((key) => typeof item[key] === "string") && Number.isFinite(Date.parse(item.createdAt)) && ["unread", "read"].includes(item.status)) : empty; }
  catch { cached = empty; }
  return cached;
}
function subscribe(callback: () => void) { window.addEventListener("storage", callback); window.addEventListener(changed, callback); return () => { window.removeEventListener("storage", callback); window.removeEventListener(changed, callback); }; }
// The store contains received replies only; the overview may show a separate example when empty.
export function usePlannerVendorReplies() { return useSyncExternalStore(subscribe, readVendorReplies, () => empty); }
export function markVendorReplyRead(id: string) {
  const replies = readVendorReplies(); if (!replies.some((item) => item.id === id)) throw Error("This reply is no longer available.");
  window.localStorage.setItem(vendorReplyStorageKey, JSON.stringify(replies.map((item) => item.id === id ? { ...item, status: "read" } : item)));
  raw = undefined; window.dispatchEvent(new Event(changed));
}

/** The prototype's vendor workspace reads these messages from the same persisted conversation. */
export function respondToVendorReply(reply: PlannerVendorReply, kind: "accepted" | "declined" | "message", body: string, channels?: VendorMessageChannel[]) {
  if (!body.trim() || (kind === "message" && body.trim().length > 5000)) throw Error("Write a message of up to 5,000 characters.");
  if (channels && (!channels.length || channels.some(channel => !vendorMessageChannels.includes(channel)))) throw Error("Choose a delivery channel.");
  const replies = readVendorReplies();
  const current = replies.find(item => item.id === reply.id) ?? reply;
  if (kind !== "message" && current.decision) {
    if (current.decision === kind) return () => {};
    throw Error("This quote already has a decision.");
  }
  const next: PlannerVendorReply = {
    ...current, status: kind === "message" ? current.status : "read",
    decision: kind === "message" ? current.decision : kind,
    plannerMessages: [...(current.plannerMessages ?? []), { id: crypto.randomUUID(), body: body.trim(), kind, createdAt: new Date().toISOString(), ...(channels?.length ? { channels: [...new Set(channels)] } : {}) }],
  };
  window.localStorage.setItem(vendorReplyStorageKey, JSON.stringify([...replies.filter(item => item.id !== next.id), next]));
  raw = undefined; window.dispatchEvent(new Event(changed));
  return (verifyOnly = false) => {
    const latest = readVendorReplies();
    if (JSON.stringify(latest.find(item => item.id === next.id)) !== JSON.stringify(next)) {
      throw Error("The vendor’s reply was updated. This booking can’t be undone here.");
    }
    if (verifyOnly) return;
    window.localStorage.setItem(vendorReplyStorageKey, JSON.stringify(latest.flatMap(item => item.id === next.id
      ? replies.filter(previous => previous.id === next.id) : [item])));
    raw = undefined; window.dispatchEvent(new Event(changed));
  };
}
