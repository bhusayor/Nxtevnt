/** Public pricing examples. Never use these values to charge or deduct credits. */
export const demoPricing = {
  plans: [
    { name: "Clients", price: "Free", caption: "for standard events", features: ["Event, budget and guests pages", "Guest website and registry", "Invite your planner and vendors"], note: "Optional extras (e.g., guest messaging) run on credits.", action: "Plan my event" },
    { name: "Planners", price: "1 credit", caption: "per converted event", features: ["Free to join · unlimited proposals", "Templates & team tools", "Nimi access"], note: "No monthly subscription. Grow at your own pace." },
    { name: "Vendors", price: "Free", caption: "to join", features: ["Public profile and rate cards", "Quote requests and bookings", "Optional premium for more visibility"], note: "Your listing is free. Upgrade only if you want to.", action: "List my business" },
  ],
  bundles: [
    { name: "Single Credit", credits: 1, price: 25000, regularPrice: 50000 },
    { name: "Starter Pack", credits: 3, price: 60000, regularPrice: 120000 },
    { name: "Growth Pack", credits: 5, price: 90000, regularPrice: 180000 },
    { name: "Pro Pack", credits: 10, price: 150000, regularPrice: 300000 },
  ],
  validity: "Demo rule: unused credits expire 12 months after purchase.",
  answer: "Demo pricing: a planner’s Standard event uses 1 credit. Premium uses 2 credits, or 1 extra to upgrade from Standard. A single credit is ₦25,000 in the example promotion. Clients can plan Standard events for free, and vendors can list for free.",
} as const;

export const formatCreditPrice = (amount: number) => `₦${amount.toLocaleString("en-NG")}`;
