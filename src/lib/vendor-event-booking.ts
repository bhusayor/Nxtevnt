import type { PlannerEvent } from "./planner-events";
import type { SavedVendor } from "./planner-business-workspace";
import type { BudgetItem, BudgetStore } from "./planner-budget";
import { eligibleVendorEvent } from "./vendor-services";
export type VendorBookingDraft = { id: string; eventId: string; currency: string; groupId: string; groupName: string; itemId: string; service: string; amount: number; paymentDate: string; notes: string };
export function vendorBookingChange(vendor: SavedVendor, draft: VendorBookingDraft, event: PlannerEvent, store: BudgetStore, today: string, now = new Date().toISOString()) {
  if (draft.eventId !== event.id || !eligibleVendorEvent(event, today)) throw Error("Choose an upcoming active event. Leads must be converted first.");
  if (!draft.id || !vendor.id || !vendor.name.trim()) throw Error("Choose a vendor before recording a booking.");
  const saved = store.items.find(item => item.sourceVendorBookingId === draft.id);
  if (saved) { if (saved.eventId !== event.id || saved.vendor.toLowerCase() !== vendor.name.trim().toLowerCase()) throw Error("This booking reference is already in use."); return { store, item: saved }; }
  if (!Number.isFinite(draft.amount) || draft.amount <= 0 || !Number.isSafeInteger(Math.round(draft.amount * 100)) || Math.abs(draft.amount * 100 - Math.round(draft.amount * 100)) > .001) throw Error("Enter the agreed amount above zero, with up to two decimal places.");
  if (!draft.service.trim() || draft.service.length > 120 || draft.notes.length > 3000) throw Error("Add a service name of up to 120 characters and notes of up to 3,000 characters.");
  if (draft.paymentDate) { const date = new Date(`${draft.paymentDate}T12:00:00Z`); if (!/^\d{4}-\d{2}-\d{2}$/.test(draft.paymentDate) || !Number.isFinite(date.getTime()) || date.toISOString().slice(0, 10) !== draft.paymentDate) throw Error("Choose a valid payment date."); }
  const currency = event.currency || "NGN";
  if (draft.currency !== currency) throw Error("The event currency changed. Reselect the event and review the agreed amount.");
  const group = draft.groupId === "new" ? { id: `vendor-booking-group:${draft.id}`, eventId: event.id, name: draft.groupName.trim(), currency, createdAt: now } : store.groups.find(group => group.id === draft.groupId && group.eventId === event.id && group.currency === currency);
  if (!group || !group.name || group.name.length > 100) throw Error("Choose a budget group or name a new one.");
  const existing = draft.itemId === "new" ? undefined : store.items.find(item => item.id === draft.itemId && item.eventId === event.id && item.groupId === group.id && item.currency === currency && item.status !== "cancelled");
  if (draft.itemId !== "new" && !existing) throw Error("Choose a current budget item in this group.");
  if (existing?.vendor.trim() && existing.vendor.trim().toLowerCase() !== vendor.name.trim().toLowerCase()) throw Error("This item belongs to another vendor. Choose a different item.");
  if (existing && draft.amount < Math.max(existing.invoiced, existing.paid)) throw Error("The agreed amount cannot be below money already invoiced or paid.");
  const contact = { name: vendor.name, phone: vendor.phone, whatsapp: vendor.phone, email: vendor.email };
  const item: BudgetItem = existing ? { ...existing, sourceVendorBookingId: draft.id, vendor: vendor.name.trim(), vendorStatus: "booked", vendorContact: { name: vendor.name, phone: vendor.phone || existing.vendorContact?.phone || "", whatsapp: vendor.phone || existing.vendorContact?.whatsapp || "", email: vendor.email || existing.vendorContact?.email || "" }, budgeted: draft.amount, unitPrice: draft.amount / Math.max(1, existing.quantity || 1), paymentDate: draft.paymentDate || existing.paymentDate, notes: [existing.notes, draft.notes.trim()].filter(Boolean).join("\n\n") } : { id: `vendor-booking:${draft.id}`, sourceVendorBookingId: draft.id, eventId: event.id, groupId: group.id, name: draft.service.trim(), vendor: vendor.name.trim(), vendorContact: contact, vendorStatus: "booked", currency, budgeted: draft.amount, pricedAs: "flat-fee", quantity: 1, unitPrice: draft.amount, invoiced: 0, paid: 0, paymentDate: draft.paymentDate, notes: draft.notes.trim(), status: "unpaid", installments: [], payments: [], attachments: [], createdAt: now };
  return { item, store: { ...store, groups: draft.groupId === "new" ? [...store.groups, group] : store.groups, items: existing ? store.items.map(row => row.id === item.id ? item : row) : [...store.items, item] } };
}
