export const vendorServiceCatalog = [
  { label: "Fashion & beauty", services: ["Accessories", "Bridal", "Grooming", "Makeup", "Outfits", "Tailoring", "Traditional attire"] },
  { label: "Food & drinks", services: ["Bartender", "Bar", "Cake", "Catering", "Cocktail", "Desserts", "Drinks", "Mocktail", "Small chops"] },
  { label: "Event support", services: ["Cleanup", "Guest experience", "Invitations", "Parking", "Security", "Stationery", "Transportation", "Ushers"] },
  { label: "Entertainment", services: ["Cultural display", "DJ", "Entertainment", "Fireworks", "Games", "Live band", "MC"] },
  { label: "Design & production", services: ["Decor", "Florals", "Lighting", "Photography", "Sound", "Video"] },
  { label: "Venues & rentals", services: ["Venue", "Rentals", "Furniture", "Marquee", "Accommodation"] },
];
export function vendorServiceGroups(categories: string[]) {
  const own = [...new Set(categories.filter(Boolean))];
  return [{ label: "Vendor services", services: own }, ...vendorServiceCatalog.map(group => ({ ...group, services: group.services.filter(service => !own.some(value => value.toLowerCase() === service.toLowerCase())) }))].filter(group => group.services.length);
}
export function eligibleVendorEvent(event: { stage?: string; cancelledAt?: string; date: string }, today: string) { return event.stage !== "prospect" && !event.cancelledAt && (!event.date || event.date >= today); }
