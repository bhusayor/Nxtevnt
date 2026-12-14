"use client";
import { useMemo, useSyncExternalStore } from "react";
export type SavedVendor = { id: string; name: string; categories: string[]; city: string; phone: string; email: string; instagram: string; currency: string; price?: number; preferred: boolean; directory?: boolean; directoryProfileId?: string };
export type VendorReview = { id: string; vendorId: string; rating: number; note: string; createdAt: string; eventId?: string; eventName?: string };
export type StaffDetail = { role: "Lead planner" | "Coordinator" | "Assistant"; email: string; phone?: string; salary: number; currency: string; permissions: string[] };
export type StaffCheckIn = { id: string; memberId: string; month: string; rating: "Outstanding" | "Strong" | "Steady" | "Needs support"; note: string; sharedWith?: string; updatedAt: string };
export type ReviewRequest = { id: string; token: string; clientId: string; clientName: string; eventId: string; createdAt: string; submittedAt?: string; rating?: number; body?: string };
export type BusinessWorkspace = { vendors: SavedVendor[]; vendorReviews: VendorReview[]; staff: Record<string, StaffDetail>; checkIns: StaffCheckIn[]; reviewRequests: ReviewRequest[]; lessons: string[] };
const key = "nxtevnt.planner.business-workspace.v1", changed = "nxtevnt:business-workspace-changed";
const empty: BusinessWorkspace = { vendors: [], vendorReviews: [], staff: {}, checkIns: [], reviewRequests: [], lessons: [] };
let last: string | null | undefined, cached = empty;
export function readBusinessWorkspace(): BusinessWorkspace {
  if (typeof window === "undefined") return empty;
  let raw: string | null; try { raw = window.localStorage.getItem(key); } catch { return empty; }
  if (raw === last) return cached; last = raw;
  try { const parsed = JSON.parse(raw || "null"); cached = parsed && typeof parsed === "object" ? { vendors: Array.isArray(parsed.vendors) ? parsed.vendors : [], vendorReviews: Array.isArray(parsed.vendorReviews) ? parsed.vendorReviews : [], staff: parsed.staff && typeof parsed.staff === "object" ? parsed.staff : {}, checkIns: Array.isArray(parsed.checkIns) ? parsed.checkIns : [], reviewRequests: Array.isArray(parsed.reviewRequests) ? parsed.reviewRequests : [], lessons: Array.isArray(parsed.lessons) ? parsed.lessons.filter((item: unknown) => typeof item === "string") : [] } : empty; } catch { cached = empty; }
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
  const viewer = businessViewer();
  if (viewer !== "owner") throw Error("Only the business owner can record a monthly check-in.");
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(checkIn.month) || !["Outstanding", "Strong", "Steady", "Needs support"].includes(checkIn.rating) || !checkIn.note.trim() || checkIn.note.length > 3000) throw Error("Choose a month and rating, and add a note of up to 3,000 characters.");
  updateBusinessWorkspace(store => { if (checkIn.sharedWith && store.staff[checkIn.sharedWith]?.role !== "Lead planner") throw Error("Share only with a lead planner you choose."); return { ...store, checkIns: [...store.checkIns.filter(row => !(row.memberId === checkIn.memberId && row.month === checkIn.month)), { ...checkIn, note: checkIn.note.trim() }] }; });
}
export function saveStaffDetail(id: string, detail: StaffDetail) { if (businessViewer() !== "owner") throw Error("Only the owner can change staff roles and pay."); if (!Number.isFinite(detail.salary) || detail.salary < 0 || !rolePermissions[detail.role] || detail.permissions.some(value => !staffPermissions.includes(value))) throw Error("Check this staff member’s role and monthly pay."); const phone = detail.phone?.trim(); if (phone && !/^\+?[\d ()-]{5,}$/.test(phone)) throw Error("Check the staff phone number."); updateBusinessWorkspace(store => ({ ...store, staff: { ...store.staff, [id]: { ...detail, phone } }, checkIns: detail.role === "Lead planner" ? store.checkIns : store.checkIns.map(row => row.sharedWith === id ? { ...row, sharedWith: undefined } : row) })); }
export function useVisibleCheckIns() { const store = useBusinessWorkspace(), viewer = useBusinessViewer(); return useMemo(() => visibleCheckIns(store.checkIns, viewer), [store.checkIns, viewer]); }

export function offboardBusinessStaff(id: string) { if (businessViewer() !== "owner") throw Error("Only the owner can remove staff access."); updateBusinessWorkspace(store => { const staff = { ...store.staff }; delete staff[id]; return { ...store, staff, checkIns: store.checkIns.map(row => row.sharedWith === id ? { ...row, sharedWith: undefined } : row) }; }); }
