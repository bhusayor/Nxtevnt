"use client";
import { buildBusinessDemoContent } from "./business-demo-content";
import { getPlannerProfile } from "./planner-business";
import type { PlannerEvent } from "./planner-events";
import type { PlannerClient } from "./planner-clients";
import type { PlannerTeamMember } from "./planner-team";
import type { BudgetStore } from "./planner-budget";
import type { BusinessWorkspace } from "./planner-business-workspace";
import type { PlannerInquiry } from "./planner-business";
import type { PlannerVendorReply } from "./planner-vendor-replies";
import type { QuestionnaireTemplate } from "./questionnaires";

export const businessDemoMarker = "nxtevnt.planner.business-demo-content.v1";
const keys = { events: "nxtevnt.planner.events.v1", clients: "nxtevnt.planner.clients.v1", team: "nxtevnt.planner.team.v1", business: "nxtevnt.planner.business-workspace.v1", profile: "nxtevnt.planner.profile.v1", budget: "nxtevnt.planner.budget.v1", inquiries: "nxtevnt.planner.inquiries.v1", replies: "nxtevnt.planner.vendor-replies.v1", templates: "nxtevnt.planner.questionnaire-templates.v1" };
const append = <T extends { id: string }>(current: T[], incoming: T[]) => [...current, ...incoming.filter(item => !current.some(existing => existing.id === item.id))];
function read<T>(key: string, fallback: T, valid: (value: unknown) => boolean): T {
  const raw = window.localStorage.getItem(key);
  if (raw === null) return fallback;
  const parsed: unknown = JSON.parse(raw);
  if (!valid(parsed)) throw Error("Existing workspace content could not be read. Sample content was not added.");
  return parsed as T;
}
const object = (value: unknown): value is Record<string, unknown> => Boolean(value && typeof value === "object" && !Array.isArray(value));
/** One additive, retry-safe population of the prototype. Never spends credits or sends messages. */
export function seedBusinessDemoContent(today = new Date().toLocaleDateString("sv-SE", { timeZone: "Africa/Lagos" })) {
  if (typeof window === "undefined" || process.env.NEXT_PUBLIC_BUSINESS_DEMO_CONTENT === "off" || window.sessionStorage.getItem("nxtevnt.planner.staff-id") || window.localStorage.getItem(businessDemoMarker) === "done") return false;
  const events = read<PlannerEvent[]>(keys.events, [], Array.isArray), clients = read<PlannerClient[]>(keys.clients, [], Array.isArray), members = read<PlannerTeamMember[]>(keys.team, [], Array.isArray);
  const empty: BusinessWorkspace = { vendors: [], vendorReviews: [], staff: {}, checkIns: [], reviewRequests: [], lessons: [] };
  const business = { ...empty, ...read<Partial<BusinessWorkspace>>(keys.business, {}, object) };
  if (![business.vendors, business.vendorReviews, business.checkIns, business.reviewRequests, business.lessons].every(Array.isArray) || !object(business.staff)) throw Error("Existing business content could not be read.");
  const budget = read<BudgetStore>(keys.budget, { groups: [], items: [], deletedLegacyIds: [] }, value => object(value) && Array.isArray(value.groups) && Array.isArray(value.items));
  const inquiries = read<PlannerInquiry[]>(keys.inquiries, [], Array.isArray), replies = read<PlannerVendorReply[]>(keys.replies, [], Array.isArray), templates = read<QuestionnaireTemplate[]>(keys.templates, [], Array.isArray);
  read(keys.profile, null, value => value === null || object(value));
  const profile = getPlannerProfile(), demo = buildBusinessDemoContent(today);
  // Keep real contacts separate when a sample happens to have the same display name.
  for (const client of demo.clients) if (clients.some(existing => existing.id !== client.id && existing.name.toLowerCase() === client.name.toLowerCase())) {
    const previous = client.name; client.name += " · Sample";
    demo.events.filter(event => event.clientId === client.id).forEach(event => { event.clientName = client.name; });
    demo.profileReviews.filter(review => review.author === previous).forEach(review => { review.author = client.name; });
    demo.inquiries.filter(inquiry => inquiry.name === previous).forEach(inquiry => { inquiry.name = client.name; });
    demo.business.reviewRequests.filter(request => request.clientId === client.id).forEach(request => { request.clientName = client.name; });
  }
  const ownerName = window.sessionStorage.getItem("nxtevnt-signup-name") || "Amaka Okafor";
  for (const member of demo.members) if (member.name.toLowerCase() === ownerName.toLowerCase() || members.some(existing => existing.id !== member.id && existing.name.toLowerCase() === member.name.toLowerCase())) member.name += " · Sample";
  for (const vendor of demo.business.vendors) if (business.vendors.some(existing => existing.id !== vendor.id && existing.name.toLowerCase() === vendor.name.toLowerCase()) || budget.items.some(item => item.vendor?.toLowerCase() === vendor.name.toLowerCase())) {
    const previous = vendor.name; vendor.name += " · Sample";
    demo.items.filter(item => item.vendor === previous).forEach(item => { item.vendor = vendor.name; if (item.vendorContact) item.vendorContact.name = vendor.name; });
    demo.replies.filter(reply => reply.vendor === previous).forEach(reply => { reply.vendor = vendor.name; });
  }
  const accounts = demo.accounts.map(account => ({ ...account, name: `${profile.brand.toUpperCase()} · DEMO`, isDefault: account.isDefault && !profile.accounts.some(existing => existing.currency === account.currency) }));
  const nextBusiness: BusinessWorkspace = { ...business, vendors: append(business.vendors, demo.business.vendors), vendorReviews: append(business.vendorReviews, demo.business.vendorReviews), staff: { ...demo.business.staff, ...business.staff }, checkIns: append(business.checkIns, demo.business.checkIns.filter(row => !business.checkIns.some(existing => existing.memberId === row.memberId && existing.month === row.month))), reviewRequests: append(business.reviewRequests, demo.business.reviewRequests), lessons: [...new Set([...business.lessons, ...demo.business.lessons])] };
  const values: Record<string, unknown> = {
    [keys.events]: append(events, demo.events), [keys.clients]: append(clients, demo.clients), [keys.team]: append(members, demo.members), [keys.business]: nextBusiness,
    [keys.profile]: { ...profile, accounts: append(profile.accounts, accounts), reviews: append(profile.reviews, demo.profileReviews), booking: { ...profile.booking, blockedDates: [...new Set([...profile.booking.blockedDates, ...demo.blockedDates])].sort() } },
    [keys.budget]: { ...budget, groups: append(budget.groups, demo.groups), items: append(budget.items, demo.items) },
    [keys.inquiries]: append(inquiries, demo.inquiries), [keys.replies]: append(replies, demo.replies), [keys.templates]: append(templates, [demo.questionnaire]),
    [businessDemoMarker]: "done",
  };
  const snapshots = new Map(Object.keys(values).map(key => [key, window.localStorage.getItem(key)]));
  const touched: string[] = [];
  try {
    for (const [key, value] of Object.entries(values)) { window.localStorage.setItem(key, key === businessDemoMarker ? "done" : JSON.stringify(value)); touched.push(key); }
  } catch (problem) {
    for (const key of touched.reverse()) { const previous = snapshots.get(key); try { if (previous === null || previous === undefined) window.localStorage.removeItem(key); else window.localStorage.setItem(key, previous); } catch { /* Preserve all recoverable original values if storage becomes unavailable. */ } }
    throw problem;
  }
  for (const event of ["nxtevnt:planner-events-changed", "nxtevnt:planner-clients-changed", "nxtevnt:planner-team-changed", "nxtevnt:business-workspace-changed", "nxtevnt:planner-business-changed", "nxtevnt:planner-budget-changed", "nxtevnt:vendor-replies-changed", "nxtevnt:questionnaire-templates-changed"]) window.dispatchEvent(new Event(event));
  return true;
}
