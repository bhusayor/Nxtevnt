"use client";
import { useMemo, useSyncExternalStore } from "react";
import { validatePayrollSettings, type StaffPayrollSettings } from "./staff-payroll";
import { normaliseStaffEventIds } from "./staff-event-assignments";
import { readTeamRoles } from "./planner-roles";
export type SavedVendor = { id: string; name: string; categories: string[]; city: string; phone: string; email: string; instagram: string; currency: string; price?: number; preferred: boolean; directory?: boolean; directoryProfileId?: string };
export type VendorReview = { id: string; vendorId: string; rating: number; note: string; createdAt: string; eventId?: string; eventName?: string };
export type StaffDetail = { roleId?: string; role: "Lead planner" | "Coordinator" | "Assistant"; email: string; phone?: string; salary: number; currency: string; permissions: string[]; payroll?: StaffPayrollSettings; eventScope?: "assigned" | "all"; assignedEventIds?: string[]; notes?: string; invitation?: {preparedAt: string; delivery: "not-sent"} };
export type StaffCheckIn = { id: string; memberId: string; month: string; rating: "Outstanding" | "Strong" | "Steady" | "Slipping" | "Struggling" | "Needs support"; note: string; helpingOn?: number; sharedWith?: string; updatedAt: string };
export type StaffCheckInDraft = { memberId:string;month:string;note:string;helpingOn?:number };
export type ReviewRequest = { id: string; token: string; clientId: string; clientName: string; eventId: string; createdAt: string; submittedAt?: string; rating?: number; body?: string };
export type BusinessWorkspace = { vendors: SavedVendor[]; vendorReviews: VendorReview[]; staff: Record<string, StaffDetail>; checkIns: StaffCheckIn[]; checkInDrafts?: StaffCheckInDraft[]; reviewRequests: ReviewRequest[]; lessons: string[] };
const key = "nxtevnt.planner.business-workspace.v1", changed = "nxtevnt:business-workspace-changed";
const empty: BusinessWorkspace = { vendors: [], vendorReviews: [], staff: {}, checkIns: [], reviewRequests: [], lessons: [] };
let last: string | null | undefined, cached = empty;
export function readBusinessWorkspace(): BusinessWorkspace {
  if (typeof window === "undefined") return empty;
  let raw: string | null; try { raw = window.localStorage.getItem(key); } catch { return empty; }
  if (raw === last) return cached; last = raw;
  try { const parsed = JSON.parse(raw || "null"); cached = parsed && typeof parsed === "object" ? { vendors: Array.isArray(parsed.vendors) ? parsed.vendors : [], vendorReviews: Array.isArray(parsed.vendorReviews) ? parsed.vendorReviews : [], staff: parsed.staff && typeof parsed.staff === "object" ? parsed.staff : {}, checkIns: Array.isArray(parsed.checkIns) ? parsed.checkIns : [], checkInDrafts: Array.isArray(parsed.checkInDrafts) ? parsed.checkInDrafts : [], reviewRequests: Array.isArray(parsed.reviewRequests) ? parsed.reviewRequests : [], lessons: Array.isArray(parsed.lessons) ? parsed.lessons.filter((item: unknown) => typeof item === "string") : [] } : empty; } catch { cached = empty; }
  return cached;
}
function subscribe(callback: () => void) { window.addEventListener(changed, callback); window.addEventListener("storage", callback); return () => { window.removeEventListener(changed, callback); window.removeEventListener("storage", callback); }; }
export function useBusinessWorkspace() { return useSyncExternalStore(subscribe, readBusinessWorkspace, () => empty); }
export function updateBusinessWorkspace(recipe: (store: BusinessWorkspace) => BusinessWorkspace) { const next = recipe(readBusinessWorkspace()); window.localStorage.setItem(key, JSON.stringify(next)); last = undefined; window.dispatchEvent(new Event(changed)); }
export function saveBusinessVendor(vendor: SavedVendor) {
  if (vendor.name.trim().length < 2 || vendor.name.length > 100) throw Error("Add a vendor name of 2–100 characters.");
  if (vendor.email && !/^\S+@\S+\.\S+$/.test(vendor.email)) throw Error("Check the vendor email.");
  if (vendor.price !== undefined && (!Number.isFinite(vendor.price) || vendor.price < 0)) throw Error("Enter a valid starting price.");
  updateBusinessWorkspace(store => { if (store.vendors.some(item => item.id !== vendor.id && item.name.trim().toLowerCase() === vendor.name.trim().toLowerCase())) throw Error("This vendor is already in your list."); return { ...store, vendors: [...store.vendors.filter(item => item.id !== vendor.id), { ...vendor, name: vendor.name.trim(), categories: [...new Set(vendor.categories.map(value => value.trim()).filter(Boolean))] }] }; });
}
export function saveVendorReview(review: VendorReview) { if (!Number.isInteger(review.rating) || review.rating < 1 || review.rating > 5 || !review.note.trim() || review.note.length > 2000) throw Error("Choose 1–5 stars and add a note of up to 2,000 characters."); updateBusinessWorkspace(store => ({ ...store, vendorReviews: [...store.vendorReviews.filter(item => item.id !== review.id), { ...review, note: review.note.trim() }] })); }
export const staffPermissions = ["Manage events", "Manage budgets", "Manage guests", "Manage vendors", "Manage tasks"];
export const rolePermissions: Record<StaffDetail["role"], string[]> = { "Lead planner": staffPermissions, Coordinator: ["Manage events", "Manage guests", "Manage vendors", "Manage tasks"], Assistant: ["Manage tasks"] };
export function businessViewer() { if (typeof window === "undefined") return "owner"; try { return window.sessionStorage.getItem("nxtevnt.planner.staff-id") || "owner"; } catch { return "owner"; } }
export function useBusinessViewer() { return useSyncExternalStore(subscribe, businessViewer, () => "owner"); }
export function visibleCheckIns(rows: StaffCheckIn[], viewer: string) { return rows.filter(row => viewer === "owner" || row.sharedWith === viewer); }
export function saveStaffCheckIn(checkIn: StaffCheckIn) {
  saveStaffCheckIns([checkIn]);
}
/** Validate the whole batch before writing; partial check-ins never overwrite unrated people. */
export function saveStaffCheckIns(checkIns: StaffCheckIn[], pendingDrafts:StaffCheckInDraft[] = []) {
  const viewer = businessViewer();
  if (viewer !== "owner") throw Error("Only the business owner can record a monthly check-in.");
  const keys = new Set<string>();
  for (const checkIn of checkIns) {
    const key = `${checkIn.memberId}:${checkIn.month}`;
    if (!checkIn.memberId || !/^\d{4}-(0[1-9]|1[0-2])$/.test(checkIn.month) || !["Outstanding", "Strong", "Steady", "Slipping", "Struggling", "Needs support"].includes(checkIn.rating) || typeof checkIn.note !== "string" || checkIn.note.length > 3000 || keys.has(key)) throw Error("Choose a month and rating. Notes can be up to 3,000 characters.");
    if (checkIn.helpingOn !== undefined && (!Number.isSafeInteger(checkIn.helpingOn) || checkIn.helpingOn < 0)) throw Error("Enter a whole number of events, zero or more.");
    keys.add(key);
  }
  for (const draft of pendingDrafts) {
    if (!draft.memberId || !/^\d{4}-(0[1-9]|1[0-2])$/.test(draft.month) || typeof draft.note!=="string" || draft.note.length>3000 || keys.has(`${draft.memberId}:${draft.month}`)) throw Error("Check the month and note on your draft.");
    if (draft.helpingOn!==undefined && (!Number.isSafeInteger(draft.helpingOn)||draft.helpingOn<0)) throw Error("Enter a whole number of events, zero or more.");
    keys.add(`${draft.memberId}:${draft.month}`);
  }
  updateBusinessWorkspace(store => {
    for (const checkIn of checkIns) if (checkIn.sharedWith && store.staff[checkIn.sharedWith]?.role !== "Lead planner") throw Error("Share only with a lead planner you choose.");
    return { ...store, checkIns: [...store.checkIns.filter(row => !keys.has(`${row.memberId}:${row.month}`)), ...checkIns.map(checkIn => ({ ...checkIn, note: checkIn.note.trim() }))], checkInDrafts:[...(store.checkInDrafts||[]).filter(row=>!keys.has(`${row.memberId}:${row.month}`)),...pendingDrafts.map(row=>({...row,note:row.note.trim()}))] };
  });
}
export function saveStaffDetail(id: string, detail: StaffDetail) { if (businessViewer() !== "owner") throw Error("Only the owner can change staff roles and pay."); if (id === "owner") throw Error("The account owner’s full access cannot be changed."); if (detail.roleId === "super-admin") detail = { ...detail, role: "Lead planner", permissions: [...staffPermissions], eventScope: "all" }; if (detail.roleId && !readTeamRoles().some(role => role.id === detail.roleId)) throw Error("Choose an existing role."); if (!Number.isFinite(detail.salary) || detail.salary < 0 || !rolePermissions[detail.role] || detail.permissions.some(value => !staffPermissions.includes(value))) throw Error("Check this staff member’s role and monthly pay."); if (detail.eventScope && !["assigned","all"].includes(detail.eventScope)) throw Error("Choose the events this person can see."); if (detail.notes && detail.notes.length > 3000) throw Error("Keep notes within 3,000 characters."); const assignedEventIds = normaliseStaffEventIds(detail.assignedEventIds); validatePayrollSettings(detail.payroll); const phone = detail.phone?.trim(); if (phone && !/^\+?[\d ()-]{5,}$/.test(phone)) throw Error("Check the staff phone number."); updateBusinessWorkspace(store => ({ ...store, staff: { ...store.staff, [id]: { ...detail, phone, assignedEventIds, eventScope: detail.roleId === "super-admin" ? "all" : detail.eventScope } }, checkIns: detail.role === "Lead planner" ? store.checkIns : store.checkIns.map(row => row.sharedWith === id ? { ...row, sharedWith: undefined } : row) })); }
export function useVisibleCheckIns() { const store = useBusinessWorkspace(), viewer = useBusinessViewer(); return useMemo(() => visibleCheckIns(store.checkIns, viewer), [store.checkIns, viewer]); }

/** Patch access on the current record so assigning events never overwrites role or pay edits. */
export function saveStaffEventAssignments(id: string, eventScope: "all" | "assigned", assignedEventIds: string[]) {
  if (businessViewer() !== "owner") throw Error("Only the owner can assign staff to events.");
  const detail = readBusinessWorkspace().staff[id];
  if (!detail) throw Error("This staff member is no longer on your team.");
  if (id === "owner" || detail.roleId === "super-admin") throw Error("Super admin always has access to all events.");
  saveStaffDetail(id, { ...detail, eventScope, assignedEventIds });
}

export function offboardBusinessStaff(id: string) { if (businessViewer() !== "owner") throw Error("Only the owner can remove staff access."); updateBusinessWorkspace(store => { const staff = { ...store.staff }; delete staff[id]; return { ...store, staff, checkIns: store.checkIns.map(row => row.sharedWith === id ? { ...row, sharedWith: undefined } : row) }; }); }
