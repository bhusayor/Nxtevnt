import { budgetTemplates, estimateBudget } from "@/lib/event-setup-templates";

const eventTemplates = {
  Wedding: "wedding",
  "Corporate event": "corporate",
  Birthday: "celebration",
  Conference: "corporate",
  "Private party": "celebration",
};

const eventFactors: Record<keyof typeof eventTemplates, number> = {
  Wedding: 1,
  "Corporate event": 1,
  Birthday: 1,
  Conference: 1.12,
  "Private party": 1.08,
};

const cityFactors = {
  Lagos: 1,
  Abuja: 0.92,
  "Port Harcourt": 0.85,
  Ibadan: 0.74,
  Enugu: 0.73,
};

// Example multipliers applied to the planner templates, without live rates.
export const costStyles = {
  Standard: { low: 0.8, high: 1.15 },
  Premium: { low: 1.45, high: 2.1 },
  Luxury: { low: 2.65, high: 4.1 },
};

export type CostEventType = keyof typeof eventTemplates;
export type CostCity = keyof typeof cityFactors;
export type CostStyle = keyof typeof costStyles;
export type CostRange = { low: number; high: number };

export const eventTypeOptions = Object.keys(eventTemplates).map(value => ({ value, label: value }));
export const cityOptions = Object.keys(cityFactors).map(value => ({ value, label: value }));

const combinedGroups: Record<string, string> = {
  "Venue & Rentals": "Venue & rentals",
  "Catering & Drinks": "Food & drinks",
  "Decor & Styling": "Design & styling",
  "Photography & Video": "Entertainment & media",
  "Music & Entertainment": "Entertainment & media",
  "Logistics & Transport": "Production & logistics",
  "Stationery & Printing": "Print & signage",
};

type CostItem = CostRange & { name: string; category: string; guestCosts: CostRange };
type CostGroup = CostRange & { name: string; items: CostItem[] };

export function estimateEventCost(guests: number, eventType: CostEventType, city: CostCity, style: CostStyle = "Standard") {
  const template = budgetTemplates.find(item => item.id === eventTemplates[eventType]) ?? budgetTemplates[0];
  const multiplier = cityFactors[city] * eventFactors[eventType];
  const { low, high } = costStyles[style];
  const groups = new Map<string, CostGroup>();
  const total = { low: 0, high: 0 };

  for (const item of estimateBudget(template, guests)) {
    const name = combinedGroups[item.group] ?? item.group;
    const itemLow = Math.round(item.amount * multiplier * low);
    const itemHigh = Math.round(item.amount * multiplier * high);
    const group = groups.get(name) ?? { name, low: 0, high: 0, items: [] };
    group.items.push({
      name: item.name, category: item.group, low: itemLow, high: itemHigh,
      guestCosts: {
        low: itemLow - Math.round(item.base * multiplier * low),
        high: itemHigh - Math.round(item.base * multiplier * high),
      },
    });
    group.low += itemLow;
    group.high += itemHigh;
    total.low += itemLow;
    total.high += itemHigh;
    groups.set(name, group);
  }
  return { ...total, groups: [...groups.values()] };
}

// Example service descriptions for the fixed and guest-based parts of each template line.
const serviceExamples: Record<string, { fixed: string[]; guests?: string[] }> = {
  "Venue & Rentals": {
    fixed: ["Event hall hire", "Full-day ballroom hire", "Exclusive venue hire"],
    guests: ["Chairs and tables", "Upgraded seating and linen", "Custom furniture hire"],
  },
  "Catering & Drinks": {
    fixed: ["Catering setup", "Staffed service setup", "Full-service setup"],
    guests: ["Buffet meal", "Served menu", "Multi-course menu"],
  },
  "Decor & Styling": {
    fixed: ["Stage backdrop", "Entrance and stage design", "Bespoke room installation"],
    guests: ["Table centrepieces", "Fresh table florals", "Custom floral arrangements"],
  },
  "Photography & Video": { fixed: ["Photography", "Extended photo coverage", "Lead photographer and crew"] },
  "Music & Entertainment": { fixed: ["DJ and MC", "Live band and DJ", "Live act and production crew"] },
  "Logistics & Transport": {
    fixed: ["Sound and setup", "Dedicated AV crew", "Custom stage and crew"],
    guests: ["Guest transfers", "Coordinated shuttle service", "Private guest transfers"],
  },
  "Stationery & Printing": {
    fixed: ["Basic event signs", "Branded event signs", "Custom wayfinding"],
    guests: ["Printed materials", "Branded programmes", "Premium printed programmes"],
  },
};
const styleIndex = { Standard: 0, Premium: 1, Luxury: 2 };

export function comparisonLines(item: CostItem, style: CostStyle) {
  const index = styleIndex[style];
  const examples = serviceExamples[item.category];
  const guestCosts = item.guestCosts;
  const fixed = { low: item.low - guestCosts.low, high: item.high - guestCosts.high };
  const drinks = item.category === "Catering & Drinks"
    ? { low: Math.round(guestCosts.low / 4), high: Math.round(guestCosts.high / 4) }
    : null;

  return [
    { name: examples?.fixed[index] ?? item.name, perGuest: false, ...fixed },
    {
      name: examples?.guests?.[index] ?? item.name,
      perGuest: true,
      low: guestCosts.low - (drinks?.low ?? 0),
      high: guestCosts.high - (drinks?.high ?? 0),
    },
    ...(drinks ? [{
      name: ["Water and soft drinks", "Wine and cocktails", "Premium bar service"][index],
      perGuest: true,
      ...drinks,
    }] : []),
  ].filter(line => line.high > 0);
}

const millions = new Intl.NumberFormat("en-NG", { maximumFractionDigits: 1 });

export function compactNaira(value: number) {
  if (value >= 1_000_000) return `₦${millions.format(value / 1_000_000)}m`;
  if (value >= 1_000) return `₦${millions.format(value / 1_000)}k`;
  return `₦${value.toLocaleString("en-NG")}`;
}

export function formatCostRange(range: CostRange) {
  return `${compactNaira(range.low)} to ${compactNaira(range.high)}`;
}
