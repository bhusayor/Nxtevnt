import type { SavedVendor, VendorReview } from "./planner-business-workspace";
import type { BudgetItem, BudgetGroup } from "./planner-budget";
import type { PlannerEvent } from "./planner-events";
type VendorRatings = { plannerRating?: number; clientRating?: number };
export type VendorWithEvents = SavedVendor & VendorRatings & { eventIds: string[]; rating?: number; reviewCount: number };
export function plannerVendors(saved: SavedVendor[], reviews: VendorReview[], items: BudgetItem[], groups: BudgetGroup[], events: readonly PlannerEvent[], today: string): VendorWithEvents[] {
  const names = new Map<string, SavedVendor>();
  for (const item of items.filter(item => item.vendor.trim() && item.status !== "cancelled")) {
    const key = item.vendor.trim().toLowerCase(); if (names.has(key)) continue;
    const group = groups.find(group => group.id === item.groupId), event = events.find(event => event.id === item.eventId);
    names.set(key, { id: `vendor:${key}`, name: item.vendor.trim(), categories: group ? [group.name] : [], city: event?.city || "", phone: item.vendorContact?.phone || "", email: item.vendorContact?.email || "", instagram: "", currency: item.currency, preferred: false });
  }
  for (const vendor of saved) names.set(vendor.name.trim().toLowerCase(), vendor);
  const currentIds = new Set(events.filter(event => event.stage !== "prospect" && !event.cancelledAt && event.date >= today).map(event => event.id));
  return [...names.values()].map(vendor => {
    const ownReviews = reviews.filter(review => review.vendorId === vendor.id);
    const eventIds = [...new Set(items.filter(item => item.vendor.trim().toLowerCase() === vendor.name.trim().toLowerCase() && item.vendorStatus === "booked" && item.eventId && currentIds.has(item.eventId) && item.status !== "cancelled").map(item => item.eventId!))];
    const sample = plannerVendorDirectory.find(profile => vendor.id === profile.id || vendor.id === profile.sampleVendorId || vendor.directoryProfileId === profile.id);
    const rating = ownReviews.length ? ownReviews.reduce((sum, review) => sum + review.rating, 0) / ownReviews.length : undefined;
    return { ...vendor, eventIds, reviewCount: ownReviews.length, rating, plannerRating: sample?.plannerRating ?? rating, clientRating: sample?.clientRating };
  }).sort((a, b) => a.name.localeCompare(b.name));
}
// Illustrative directory profiles only; no live directory or vendor messaging is implied.
export const directoryPreview: (SavedVendor & VendorRatings & { sampleVendorId?: string })[] = [
  { id: "directory-eden", sampleVendorId: "business-demo:vendor-eden", name: "Eden Bloom Styling", categories: ["Decor", "Florals"], city: "Lagos", currency: "NGN", price: 900000, phone: "", email: "", instagram: "", preferred: false, directory: true, plannerRating: 4.8, clientRating: 4.9 },
  { id: "directory-ndudi", sampleVendorId: "business-demo:vendor-ndudi", name: "Ndudi Kitchen", categories: ["Catering", "Small chops"], city: "Enugu", currency: "NGN", price: 9500, phone: "", email: "", instagram: "", preferred: false, directory: true, plannerRating: 4.9, clientRating: 4.7 },
  { id: "directory-sugar", sampleVendorId: "business-demo:vendor-sugar", name: "Sugar Lane", categories: ["Cake", "Desserts"], city: "Lagos", currency: "NGN", price: 280000, phone: "", email: "", instagram: "", preferred: false, directory: true, plannerRating: 4.6, clientRating: 4.8 },
];

export const plannerVendorDirectory: typeof directoryPreview = [
  ...directoryPreview,
  { id: "directory-golden-hour", name: "Golden Hour Films", categories: ["Photography", "Video"], city: "Abuja", currency: "NGN", price: 750000, phone: "", email: "", instagram: "", preferred: false, directory: true, plannerRating: 4.7, clientRating: 4.9 },
];
