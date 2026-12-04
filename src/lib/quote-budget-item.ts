import { budgetGroupNames, getEventBudgetContext, type BudgetGroup, type BudgetItem } from "./planner-budget";
import type { PlannerEvent } from "./planner-events";

export type QuoteItemChoice = { itemId: string; service: string; name: string; groupName: string; budget: string };

const quoteGroupsByService = [
  { group: "Photography & Video", services: ["Photography", "Video"] },
  { group: "Decor & Styling", services: ["Decor", "Florals", "Lighting"] },
  { group: "Venue & Rentals", services: ["Venue", "Rentals", "Furniture", "Marquee"] },
  { group: "Catering & Drinks", services: ["Bartender", "Bar", "Cake", "Catering", "Cocktail", "Desserts", "Drinks", "Mocktail", "Small chops"] },
  { group: "Music & Entertainment", services: ["Cultural display", "DJ", "Entertainment", "Fireworks", "Games", "Live band", "MC", "Sound"] },
  { group: "Attire & Beauty", services: ["Accessories", "Bridal", "Grooming", "Makeup", "Outfits", "Tailoring", "Traditional attire"] },
  { group: "Logistics & Transport", services: ["Parking", "Transportation"] },
  { group: "Stationery & Printing", services: ["Invitations", "Stationery"] },
  { group: "Security", services: ["Security"] },
  { group: "Accommodation", services: ["Accommodation"] },
] satisfies { group: (typeof budgetGroupNames)[number]; services: string[] }[];

export function quoteGroupForService(service: string) {
  return quoteGroupsByService.find(entry => entry.services.includes(service))?.group ?? "Miscellaneous";
}

export function attachQuoteItem(event: PlannerEvent, choice: QuoteItemChoice, id: string) {
  const context = getEventBudgetContext(event);
  if (choice.itemId !== "new") {
    const item = context.items.find(item => item.id === choice.itemId && item.status !== "cancelled");
    if (!item) throw Error("Choose an item in this event’s budget.");
    return { id: item.id, groups: [], items: [] };
  }
  const name = choice.name.trim();
  const budgeted = Number(choice.budget);
  if (!choice.service || !name || name.length > 120 || !choice.groupName.trim() || !Number.isFinite(budgeted) || budgeted < 0
      || !Number.isSafeInteger(Math.round(budgeted * 100)) || Math.abs(budgeted * 100 - Math.round(budgeted * 100)) > .001) {
    throw Error("Choose a service, give the item a name and check its budget amount.");
  }
  const now = new Date().toISOString();
  const currency = event.currency || "NGN";
  const existing = context.groups.find(group => group.name.toLowerCase() === choice.groupName.toLowerCase());
  const group: BudgetGroup = existing ?? { id: `${id}:group`, eventId: event.id, currency, name: choice.groupName, createdAt: now };
  const item: BudgetItem = {
    id, eventId: event.id, groupId: group.id, name, quoteService: choice.service, currency, budgeted, vendor: "", vendorStatus: "sourcing",
    pricedAs: "flat-fee", quantity: 1, unitPrice: budgeted, invoiced: 0, paid: 0, paymentDate: "", status: "unpaid",
    attachments: [], installments: [], payments: [], notes: "", createdAt: now,
  };
  return { id, groups: existing ? [] : [group], items: [item] };
}
