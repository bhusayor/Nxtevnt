import type { PlannerEvent } from "./planner-events";
import type { BudgetAttachment, BudgetItem } from "./planner-budget";
import type { PlannerVendorReply } from "./planner-vendor-replies";
import type { VendorQuoteRequest } from "./planner-vendor-requests";

export const quoteChannels = ["WhatsApp", "Email", "Call", "In person", "In app", "Other"] as const;
export type QuoteChannel = typeof quoteChannels[number];
export type QuotePrice = {
  amount: number; currency: string; validUntil?: string; deposit?: number; depositUnit?: "percent"; includes?: string;
  rate?: number; rateCurrency?: string; attachments?: BudgetAttachment[];
};
export type QuoteEntry = {
  id: string; kind: "asked" | "reply" | "note" | "closed"; at: string; body: string;
  channel?: QuoteChannel; nimi?: boolean; receivedBy?: string; price?: QuotePrice; attachments?: BudgetAttachment[];
};
export type QuoteStatus = "received" | "waiting" | "shortlisted" | "booked" | "declined" | "not-chosen" | "closed" | "archived" | "expired" | "inactive";
export type SavedQuote = {
  id: string; eventId: string; itemId?: string; vendor?: string; phone?: string; email?: string;
  status?: QuoteStatus; updatedAt?: string; restoredAt?: string; replyBy?: string; entries: QuoteEntry[];
};
export type EventQuote = SavedQuote & {
  vendor: string; phone: string; email: string; status: QuoteStatus; entries: QuoteEntry[];
  price?: QuotePrice; previous?: QuotePrice; channel?: QuoteChannel;
  lastActivity: string; waitingSince?: string; reply?: PlannerVendorReply; request?: VendorQuoteRequest; item?: BudgetItem;
};
export const quoteStatusLabels: Record<QuoteStatus, string> = {
  received: "Received", waiting: "Waiting for a reply", shortlisted: "Shortlisted", booked: "Booked",
  declined: "Declined", "not-chosen": "Not chosen", closed: "Request closed", archived: "Archived", expired: "Expired", inactive: "Inactive",
};
export const isArchivedQuote = ({ status }: Pick<EventQuote, "status">) => ["declined", "not-chosen", "closed", "archived", "expired", "inactive"].includes(status);
export const requestQuoteId = (id: string) => `request:${id}`;
export const replyQuoteId = (reply: PlannerVendorReply) => reply.requestId ? requestQuoteId(reply.requestId) : `reply:${reply.id}`;
export function eventQuotesHref(eventId: string, quoteId?: string) {
  const query = new URLSearchParams({ section: "budget", tab: "quotes" });
  if (quoteId) query.set("quote", quoteId);
  return `/planner/events/${encodeURIComponent(eventId)}?${query}`;
}
export const quoteDay = (at: string) => new Date(at).toLocaleDateString("sv-SE", { timeZone: "Africa/Lagos" });
export function daysBetween(then: string, today: string) {
  return (Date.parse(today) - Date.parse(then)) / 86_400_000;
}
export function waitingAge(at: string, today: string) {
  const days = daysBetween(quoteDay(at), today);
  return days <= 0 ? "Today" : days === 1 ? "1 day ago" : `${days} days ago`;
}
export function quoteValue(price: QuotePrice | undefined, eventCurrency: string) {
  if (!price) return undefined;
  if (price.currency === eventCurrency) return price.amount;
  if (price.rateCurrency === eventCurrency && price.rate && Number.isFinite(price.rate)) {
    const cents = Math.round(price.amount * price.rate * 100);
    if (Number.isSafeInteger(cents) && cents > 0) return cents / 100;
  }
}
export function nearExpiry(quote: EventQuote, today: string) {
  return Boolean(quote.price?.validUntil && !isArchivedQuote(quote) && quote.status !== "booked"
    && daysBetween(today, quote.price.validUntil) >= 0 && daysBetween(today, quote.price.validUntil) <= 7);
}
export function quoteTerms(quote: EventQuote) {
  return {
    includes: quote.entries.findLast(entry => entry.price?.includes)?.price?.includes,
    deposit: quote.entries.findLast(entry => entry.price?.deposit !== undefined)?.price,
    lastHeard: quote.entries.findLast(entry => entry.kind === "reply")?.at,
  };
}
export function quoteChannelFrom(value?: string): QuoteChannel {
  if (value?.toLowerCase().replace("-", " ") === "in app") return "In app";
  return quoteChannels.find(channel => channel.toLowerCase() === value?.toLowerCase()) ?? "Other";
}
const normalize = (name: string) => name.trim().toLowerCase();
export function assembleEventQuotes(
  event: Pick<PlannerEvent, "id" | "currency">, items: readonly BudgetItem[], stored: readonly SavedQuote[],
  requests: readonly VendorQuoteRequest[], replies: readonly PlannerVendorReply[], today: string,
  phones: ReadonlyMap<string, string> = new Map(),
) {
  const requestById = new Map(requests.filter(request => request.eventId === event.id).map(request => [requestQuoteId(request.id), request]));
  const eventReplies = replies.filter(reply => reply.eventId === event.id);
  const repliesById = new Map<string, PlannerVendorReply[]>();
  for (const reply of eventReplies) {
    const id = replyQuoteId(reply);
    const grouped = repliesById.get(id) ?? [];
    grouped.push(reply);
    repliesById.set(id, grouped);
  }
  const savedById = new Map(stored.filter(quote => quote.eventId === event.id).map(quote => [quote.id, quote]));
  const ids = new Set([...requestById.keys(), ...repliesById.keys(), ...savedById.keys()]);
  const eventItems = items.filter(item => item.eventId === event.id && item.status !== "cancelled");
  return Array.from(ids, id => {
    const request = requestById.get(id);
    const responses = [...(repliesById.get(id) ?? [])].sort((a, b) => a.createdAt.localeCompare(b.createdAt));
    const reply = responses.at(-1);
    const saved = savedById.get(id);
    const explicit = saved?.itemId ?? request?.budgetItemId;
    const services = [...(request?.services ?? []), ...responses.flatMap(row => [row.subject, ...(row.requestedService?.split(",") ?? [])])];
    const exact = eventItems.filter(item => services.some(service => normalize(item.name) === normalize(service) || (item.quoteService && normalize(item.quoteService) === normalize(service))));
    const linked = eventItems.find(item => responses.some(row => item.sourceVendorReplyId === row.id) || item.sourceVendorReplyId === id);
    const item = (explicit && eventItems.find(item => item.id === explicit)) || linked || (!explicit && exact.length === 1 ? exact[0] : undefined);
    const entries: QuoteEntry[] = [...(saved?.entries ?? [])];
    if (request) entries.push({ id: request.id, at: request.createdAt, kind: "asked", channel: "In app", body: request.notes || `Requested a quote for ${request.services.join(", ")}.` });
    else if (reply?.originalRequest) entries.push({ id: `${reply.id}:original`, at: reply.createdAt, kind: "asked", body: reply.originalRequest });
    for (const row of responses) {
      entries.push({ id: row.id, at: row.createdAt, kind: "reply", channel: quoteChannelFrom(row.receivedVia), body: row.message, attachments: row.attachments, price: row.quotedAmount && row.quotedAmount > 0 ? { amount: row.quotedAmount, currency: row.quotedCurrency || event.currency || "NGN", attachments: row.attachments } : undefined });
      for (const message of row.plannerMessages ?? []) {
        if (message.kind === "message") entries.push({ id: message.id, at: message.createdAt, kind: "asked", channel: "In app", body: message.body });
      }
    }
    entries.sort((a, b) => a.at.localeCompare(b.at));
    const prices = entries.filter(entry => entry.price);
    const priced = prices.at(-1);
    const price = priced?.price;
    const previous = prices.findLast(entry => entry.price?.amount !== price?.amount || entry.price?.currency !== price?.currency)?.price;
    const exchange = entries.findLast(entry => entry.kind !== "note");
    const lastActivity = [entries.at(-1)?.at, saved?.updatedAt, saved?.restoredAt].filter(Boolean).sort().at(-1) ?? "";
    const waitingSince = exchange?.kind === "asked" ? exchange.at : undefined;
    let status: QuoteStatus = waitingSince && !price ? "waiting" : "received";
    const bookingSource = item?.sourceVendorReplyId;
    const acceptedReply = eventReplies.find(row => row.id === bookingSource);
    const acceptedQuote = bookingSource && savedById.get(acceptedReply ? replyQuoteId(acceptedReply) : bookingSource);
    const bookingAt = acceptedReply?.plannerMessages?.findLast(message => message.kind === "accepted")?.createdAt || (acceptedQuote ? acceptedQuote.updatedAt : undefined);
    const vendor = saved?.vendor ?? reply?.vendor ?? request?.vendor ?? "Vendor";
    const legacyBooking = item?.vendorStatus === "booked" && !item.sourceVendorReplyId && normalize(item.vendor) === normalize(vendor) && price && quoteValue(price,item.currency) === item.budgeted;
    const currentBooking = legacyBooking || (linked?.vendorStatus === "booked" && linked.sourceVendorReplyId === (responses.find(row => row.id === linked.sourceVendorReplyId)?.id ?? id));
    if (saved?.status && saved.status !== "booked") status = saved.status;
    if (reply?.decision === "declined" && !saved?.restoredAt) status = "declined";
    if (currentBooking) status = "booked";
    else if ((saved?.status === "booked" || reply?.decision === "accepted") && !saved?.restoredAt) status = "not-chosen";
    else if (item?.vendorStatus === "booked" && bookingAt && entries[0]?.at <= bookingAt && (!saved?.restoredAt || saved.restoredAt <= bookingAt) && !isArchivedQuote({ status })) status = "not-chosen";
    if (status !== "booked" && !isArchivedQuote({ status })) {
      if (price?.validUntil && price.validUntil < today && (!saved?.restoredAt || saved.restoredAt < (priced?.at ?? ""))) status = "expired";
      else if (lastActivity && daysBetween(quoteDay(lastActivity), today) >= 90) status = "inactive";
    }
    return {
      ...saved, id, eventId: event.id, itemId: explicit ?? item?.id, item, request, reply, vendor,
      phone: saved?.phone ?? (reply?.phone || request?.phone || phones.get(normalize(vendor)) || ""),
      email: saved?.email ?? (reply?.email || request?.email || ""),
      lastActivity, entries, price, previous, channel: priced?.channel ?? exchange?.channel, waitingSince, status,
    } satisfies EventQuote;
  }).sort((a, b) => b.lastActivity.localeCompare(a.lastActivity) || a.vendor.localeCompare(b.vendor));
}

export function draftQuoteFollowUp(vendor: string, eventName: string, service: string, request?: string, tone: "warm" | "brief" = "warm") {
  const text = request?.trim();
  if (tone === "brief" && !text) return `Hi ${vendor}, could you send an update on the ${service} quote for ${eventName}? Thank you.`;
  return `Hi ${vendor}, ${text ? `I’m getting in touch about ${service} for ${eventName}.\n\n${text}` : `I’m following up on the quote for ${service} for ${eventName}. Could you let me know when you’ll have an update?`}\n\nThank you.`;
}

/** Suggest only clearly identifiable values from pasted or extracted quote text. */
export function readQuoteDraft(text: string, knownVendors: readonly string[] = []) {
  const lines = text.replace(/[\u00a0\u202f]/g, " ").split(/\r?\n/).map(line => line.trim()).filter(Boolean);
  const vendor = lines.map(line => /^(?:vendor(?: name)?|prepared by|issued by)\s*:\s*(.+)$/i.exec(line)?.[1]).find(Boolean);
  const quoteText = lines.join(" ").toLowerCase();
  const matchingVendors = [...new Map(knownVendors.filter(Boolean).map(name => [name.trim().toLowerCase(), name])).entries()]
    .filter(([name]) => {
      const offset = quoteText.indexOf(name);
      return name.length >= 4 && offset >= 0 && !/\w/.test(quoteText[offset - 1] ?? "") && !/\w/.test(quoteText[offset + name.length] ?? "");
    });
  const currencyCodes: Record<string, string> = { "₦": "NGN", "$": "USD", "£": "GBP", "€": "EUR" };
  const moneyPattern = /^(?:(NGN|USD|GBP|EUR|₦|\$|£|€)\s*)?((?:\d{1,3}(?:,\d{3})+|\d+)(?:\.\d{1,2})?)\s*(NGN|USD|GBP|EUR)?$/i;
  const candidates = [
    /^(?:new price|revised total|revised price)\b/i,
    /^(?:grand total|total due|total payable|total quote|total amount)\b/i,
    /^(?:quoted amount|quote total|quote amount|quote price|amount|total)\b/i,
  ];
  let amount: string | undefined, currency: string | undefined;
  for (const label of candidates) {
    const matches = lines.flatMap((line, index) => {
      if (!label.test(line)) return [];
      const value = line.replace(label, "").trim();
      const inLabel = value.match(/^\((NGN|USD|GBP|EUR)\)/i)?.[1];
      const remaining = value.replace(/^\((NGN|USD|GBP|EUR)\)/i, "").replace(/^\s*[:–—-]\s*/, "").trim();
      const match = (remaining || lines[index + 1] || "").match(moneyPattern);
      if (!match || !(Number(match[2].replaceAll(",", "")) > 0)) return [];
      const code = (match[1] ?? match[3] ?? inLabel)?.toUpperCase();
      return [{ amount: match[2].replaceAll(",", ""), currency: code ? currencyCodes[code] ?? code : undefined }];
    });
    if (!matches.length) continue;
    if (matches.every(match => Number(match.amount) === Number(matches[0].amount) && match.currency === matches[0].currency)) {
      [{ amount, currency }] = matches;
    }
    break;
  }
  const validity = lines.find(line => /^(?:valid until|expires on)\s*:/i.test(line))?.split(":").slice(1).join(":").trim();
  const safeDate = validity && (/^\d{4}-\d{2}-\d{2}$/.test(validity) || /^\d{1,2}\s+[a-z]{3,9}\s+\d{4}$/i.test(validity));
  const validityDate = safeDate ? new Date(`${validity} UTC`) : undefined;
  const isoDate = validityDate && Number.isFinite(validityDate.getTime()) ? validityDate.toISOString().slice(0, 10) : undefined;
  const validUntil = isoDate && (isoDate === validity || Number(isoDate.slice(8, 10)) === Number(validity?.split(/\s/)[0])) ? isoDate : undefined;
  const deposit = lines.map(line => /^deposit\s*:\s*(₦|NGN|USD|GBP|EUR|\$|£|€)?\s*([\d,]+(?:\.\d{1,2})?)\s*(%)?$/i.exec(line)).find(match => {
    const code = match?.[1]?.toUpperCase();
    return match && (!code || (!match[3] && currency === (currencyCodes[code] ?? code)));
  });
  const includes = lines.find(line => /^(?:includes|scope|what.s included)\s*:/i.test(line))?.replace(/^[^:]+:\s*/, "");
  const changes = lines.find(line => /^what changed\s*:/i.test(line))?.replace(/^[^:]+:\s*/, "");
  return {
    vendor: vendor ?? (matchingVendors.length === 1 ? matchingVendors[0][1] : undefined), amount, currency,
    ...(validUntil ? { validUntil } : {}),
    ...(deposit ? { deposit: deposit[2].replaceAll(",", ""), depositUnit: deposit[3] ? "percent" as const : "amount" as const } : {}),
    ...(includes ? { includes } : {}), ...(changes ? { changes } : {}),
  };
}
