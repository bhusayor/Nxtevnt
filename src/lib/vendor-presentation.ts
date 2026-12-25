import type { SavedVendor } from "./planner-business-workspace";
import type { VendorWithEvents } from "./planner-vendors";
export type VendorFilters = { categories: string[]; cities: string[]; current: boolean; preferred: boolean; rated?: boolean };
export const emptyVendorFilters: VendorFilters = { categories: [], cities: [], current: false, preferred: false };
export function filterVendorRows(rows: VendorWithEvents[], query: string, filters: VendorFilters) {
  const search = query.trim().toLowerCase();
  return rows.filter(vendor => `${vendor.name} ${vendor.categories.join(" ")} ${vendor.city}`.toLowerCase().includes(search)
    && (!filters.categories.length || filters.categories.some(category => vendor.categories.includes(category)))
    && (!filters.cities.length || filters.cities.includes(vendor.city))
    && (!filters.rated || Boolean(vendor.plannerRating || vendor.clientRating)) && (!filters.current || vendor.eventIds.length > 0) && (!filters.preferred || vendor.preferred));
}
export function vendorFilterGroups(categories: string[]) {
  const definitions = [
    { label: "Food & drinks", pattern: /cater|chop|food|drink|bar|cake|dessert/i },
    { label: "Style & details", pattern: /decor|floral|flower|stationery|invitation|print|fashion|beauty|makeup|hair|aso/i },
    { label: "Entertainment & production", pattern: /^(mc)$|entertain|music|sound|light|photo|video|dj/i },
    { label: "People & places", pattern: /venue|rental|usher|guest|secur|transport/i },
  ];
  const remaining = new Set(categories);
  const groups = definitions.map(group => { const options = [...remaining].filter(value => group.pattern.test(value)); options.forEach(value => remaining.delete(value)); return { label: group.label, options }; });
  if (remaining.size) groups.push({ label: "Other services", options: [...remaining] });
  return groups.filter(group => group.options.length);
}
const brands = [
  ["eden bloom", "eden", "/images/design-system/vendor-floral-studio.png", "Considered florals. Beautiful spaces."],
  ["ndudi", "ndudi", "/images/vendors/catering.jpg", "Generous flavours for every celebration."],
  ["sugar lane", "sugar", "/images/vendors/wedding-cake.jpg", "Beautifully made, down to the last layer."],
  ["frame & story", "frame", "/images/auth/nigerian-traditional-wedding.jpg", "The moments you’ll want to keep."],
  ["grand hall", "grand", "/images/auth/wedding-reception.jpg", "An elegant setting for a remarkable day."],
  ["classic bar", "classic", "/images/vendors/cocktail-bar.jpg", "Thoughtful drinks. Effortless hosting."],
  ["soundcraft", "soundcraft", "/images/auth/live-concert.jpg", "Sound and light that bring it all together."],
  ["guestpath", "guestpath", "/images/auth/gala-dinner.jpg", "A warm welcome, from arrival to farewell."],
  ["bayo", "bayo", "/images/auth/live-concert.jpg", "Good energy. A celebration that flows."],
  ["inkspot", "inkspot", "/images/design-system/template-agenda.png", "Paper details with a personal touch."],
];
export function vendorPresentation(vendor: SavedVendor) {
  const brand = brands.find(([name]) => vendor.name.toLowerCase().includes(name));
  const category = vendor.categories.join(" ").toLowerCase();
  const fallback = /cater|food|chop/.test(category) ? "/images/vendors/catering.jpg" : /bar|drink/.test(category) ? "/images/vendors/cocktail-bar.jpg" : /cake|dessert/.test(category) ? "/images/vendors/wedding-cake.jpg" : /music|sound|light|mc|entertain/.test(category) ? "/images/auth/live-concert.jpg" : "/images/design-system/event-garden-reception.png";
  return { cover: brand?.[2] || fallback, logo: brand ? `/images/vendors/${brand[1]}-logo.svg` : undefined, description: brand?.[3] || vendor.categories.join(" · ") || "A trusted partner for your next event.", position: brand?.[1] === "sugar" ? "center 42%" : "center" };
}
