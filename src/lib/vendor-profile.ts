import type { SavedVendor } from "./planner-business-workspace";
import { vendorPresentation } from "./vendor-presentation";
/** Illustrative portfolios belong only to the known sample vendors. */
export function vendorProfileGallery(vendor: SavedVendor): { src: string; caption: string }[] {
  const look = vendorPresentation(vendor);
  if (!look.logo) return [];
  const category = vendor.categories.join(" ").toLowerCase();
  const extra = /cater|chop/.test(category) ? ["/images/auth/gala-dinner.jpg", "/images/vendors/cocktail-bar.jpg"] : /cake|dessert/.test(category) ? ["/images/design-system/event-garden-reception.png", "/images/auth/gala-dinner.jpg"] : /bar|drink/.test(category) ? ["/images/auth/lagos-nightlife.jpg", "/images/auth/gala-dinner.jpg"] : /mc|music|sound|light|entertain/.test(category) ? ["/images/auth/corporate-conference.jpg", "/images/auth/lagos-nightlife.jpg"] : ["/images/design-system/event-garden-reception.png", "/images/auth/gala-dinner.jpg"];
  return [...new Set([look.cover, ...extra, "/images/auth/wedding-reception.jpg"])].slice(0, 3).map((src, index) => ({ src, caption: index === 0 ? `${vendor.categories[0] || "Event"} inspiration` : index === 1 ? "Celebration details" : "The event setting" }));
}
export function resolveVendorProfile<T extends SavedVendor>(selected: T, saved: T[]) {
  return saved.find(vendor => vendor.id === selected.id || vendor.name.trim().toLowerCase() === selected.name.trim().toLowerCase()) || selected;
}
