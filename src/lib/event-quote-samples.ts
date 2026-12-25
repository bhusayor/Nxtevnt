import { assembleEventQuotes, type QuoteEntry, type SavedQuote } from "./event-quotes";
import type { BudgetAttachment, BudgetGroup, BudgetItem } from "./planner-budget";

export const sampleQuoteListId = "sample-quotes";
export const eventQuoteListId = "event-quotes";
export const sampleQuotePrefix = "sample-quote:";
export const sampleQuoteCurrency = "NGN";

const floralQuote: BudgetAttachment = {
  id: "sample-bloomhouse-pdf",
  name: "Bloomhouse floral quote.pdf",
  type: "application/pdf",
  size: 1752,
  sourceUrl: "/quotes/bloomhouse-floral-quote.pdf",
};

/** Read-only examples displayed within the event's Quotes tab. */
export function eventQuoteSamples(eventId: string, today: string) {
  const day = (offset: number) => new Date(Date.parse(today) + offset * 86_400_000).toISOString().slice(0, 10);
  const at = (offset: number, time = "10:00:00") => `${day(offset)}T${time}Z`;
  const currency = sampleQuoteCurrency;
  const makeItem = (service: string, name: string, budgeted: number, vendor = "", source?: string): BudgetItem => ({
    id: `sample-item:${service}`, groupId: `sample-group:${service}`, eventId, currency, name, budgeted, vendor,
    sourceVendorReplyId: source && `${sampleQuotePrefix}${source}`, vendorStatus: vendor ? "booked" : "sourcing",
    invoiced: 0, paid: 0, paymentDate: "", notes: "", status: "unpaid", installments: [], attachments: [], createdAt: at(-16),
  });
  const photography = makeItem("photo", "Photography", 500_000);
  const decor = makeItem("decor", "Reception décor", 4_500_000);
  const catering = makeItem("food", "Dinner catering", 2_600_000, "Table & Thyme Catering", "table-thyme");
  const items = [photography, decor, catering];
  const groups: BudgetGroup[] = ["Photography & Video", "Decor & Styling", "Catering & Drinks"].map((name, index) => ({
    id: items[index].groupId, name, eventId, currency, createdAt: at(-16),
  }));
  const quote = (id: string, item: BudgetItem, vendor: string, entries: QuoteEntry[], status?: SavedQuote["status"], updatesOn?: number): SavedQuote => ({
    id: `${sampleQuotePrefix}${id}`, eventId, itemId: item.id, vendor, status,
    updatedAt: updatesOn === undefined ? undefined : at(updatesOn),
    entries,
  });
  const records = [
    quote("lens-light", photography, "Lens & Light Studio", [
      { id: "request", kind: "asked", at: at(-10), channel: "WhatsApp", body: "Could you price full-day coverage for a wedding reception in Lagos?" },
      { id: "original", kind: "reply", at: at(-8, "12:20:00"), channel: "Email", body: "The original package includes two photographers and a printed album.", price: { amount: 520_000, currency, deposit: 60, depositUnit: "percent", validUntil: day(6), includes: "Two photographers, full-day coverage and a printed album." } },
      { id: "change", kind: "asked", at: at(-5), channel: "Call", body: "Can you quote for one photographer and digital delivery only?" },
      { id: "revision", kind: "reply", at: at(-4, "14:30:00"), channel: "WhatsApp", receivedBy: "Amaka Okafor", body: "One photographer and digital delivery instead of the printed album.", price: { amount: 460_000, currency, deposit: 50, depositUnit: "percent", validUntil: day(3), includes: "Full-day coverage, 300 edited photos and a private online gallery." } },
      { id: "note", kind: "note", at: at(-3), body: "Ask the couple if they want a second photographer for the ceremony." },
    ]),
    quote("frames", photography, "Frames by Tobe", [
      { id: "request", kind: "asked", at: at(-9), channel: "In app", body: "Please share your package for the wedding day." },
      { id: "reply", kind: "reply", at: at(-6), channel: "In app", body: "I can cover the ceremony and reception.", price: { amount: 380_000, currency, includes: "Eight hours of coverage and 200 edited photos." } },
    ], "shortlisted"),
    quote("bloomhouse", decor, "Bloomhouse NG", [
      { id: "request", kind: "asked", at: at(-12), channel: "Call", body: "Please quote for an ivory and gold reception with flowers on every table." },
      { id: "quote", kind: "reply", at: at(-9), channel: "Email", body: "Here is our starting quote for the full reception design.", price: { amount: 4_900_000, currency, deposit: 60, depositUnit: "percent", includes: "Stage styling, aisle flowers, ceiling drapes and 40 centrepieces.", attachments: [floralQuote] } },
      { id: "change", kind: "asked", at: at(-6), channel: "WhatsApp", body: "Could you price the design without the ceiling drapes?" },
      { id: "revision", kind: "reply", at: at(-4), channel: "WhatsApp", body: "Ceiling drapes removed. The stage and flowers stay as planned.", price: { amount: 4_400_000, currency, validUntil: day(14), includes: "Stage styling, aisle flowers and 40 centrepieces." } },
      { id: "follow-up", kind: "asked", at: at(-3, "08:15:00"), channel: "WhatsApp", body: "Can the team set up the evening before, and is the 60% deposit fixed?" },
    ]),
    quote("marigold", decor, "Marigold Event Décor", [
      { id: "request", kind: "asked", at: at(-5, "07:30:00"), channel: "WhatsApp", body: "Asked for reception décor pricing and set-up availability." },
    ]),
    quote("table-thyme", catering, "Table & Thyme Catering", [
      { id: "quote", kind: "reply", at: at(-7), channel: "Email", body: "Dinner service for 200 with two menu options.", price: { amount: 2_600_000, currency, deposit: 1_300_000, includes: "Buffet dinner, service crew and tasting for two." } },
      { id: "note", kind: "note", at: at(-2), body: "Menu tasting scheduled. Confirm dietary requirements one week before the event." },
    ], "booked", -2),
    quote("pepper-leaf", catering, "Pepperleaf Kitchen", [
      { id: "quote", kind: "reply", at: at(-8), channel: "Email", body: "Dinner only. Drinks and service crew are priced separately.", price: { amount: 2_850_000, currency } },
    ], "not-chosen", -2),
    quote("silver-frame", photography, "Silver Frame Collective", [
      { id: "quote", kind: "reply", at: at(-12), channel: "Email", body: "Two photographers and an edited gallery.", price: { amount: 590_000, currency, validUntil: day(-2) } },
    ], "declined", -6),
    quote("wild-petal", decor, "Wild Petal Studio", [
      { id: "request", kind: "asked", at: at(-15), channel: "Call", body: "Asked for stage flowers and table centrepieces." },
    ], "closed", -8),
  ];
  return { groups, items, quotes: assembleEventQuotes({ id: eventId, currency }, items, records, [], [], today) };
}

export const workingExampleItemId=(eventId:string,itemId:string)=>`example-item:${eventId}:${itemId}`;
/** Keep the event’s real photography item instead of injecting a second example. */
export function visibleQuoteExamples(data:ReturnType<typeof eventQuoteSamples>,items:readonly BudgetItem[],groups:readonly BudgetGroup[]) {
 const visible=data.items.filter(sample=>!items.some(item=>item.id===workingExampleItemId(sample.eventId||"",sample.id))&&!(sample.id==="sample-item:photo"&&items.some(item=>item.status!=="cancelled"&&/photograph|photo|video|film/i.test(`${item.name} ${groups.find(group=>group.id===item.groupId)?.name||""}`))));
 const ids=new Set(visible.map(item=>item.id));
 return {...data,items:visible,quotes:data.quotes.filter(quote=>quote.item&&ids.has(quote.item.id))};
}
