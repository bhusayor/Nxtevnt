"use client";
import { withReviewPresentation } from "./moodboard-presentation-demo";
import { withReviewAgenda } from "./agenda-demo";
import { buildBusinessDemoContent, collectReviewEventId, reviewBookingItemId, reviewBookingPhone, reviewEventExpiry, reviewExpiryEventId, reviewGeneralBudgetGroupId, reviewGeneralBudgetGroupName, reviewUnbookedItemId, reviewUnbookedPayment } from "./business-demo-content";
import { eventAccessDemoId, populateEventAccessDemo, withReviewAsoEbi } from "./event-access-demo";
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

const agendaDemoMarker = "nxtevnt.planner.agenda-content.v1";

function seedReviewAgenda() {
  if (window.localStorage.getItem(agendaDemoMarker)) return;
  const events = read<PlannerEvent[]>(keys.events, [], Array.isArray);
  const existing = events.find(event => event.id === eventAccessDemoId);
  if (!existing) return;
  const event = withReviewAgenda(existing);
  if (event === existing) {
    window.localStorage.setItem(agendaDemoMarker, "done");
    return;
  }
  writeDemoContent({ [keys.events]: events.map(item => item.id === event.id ? event : item) }, agendaDemoMarker);
  window.dispatchEvent(new Event("nxtevnt:planner-events-changed"));
}

const presentationDemoMarker = "nxtevnt.planner.moodboard-presentation-content.v1";

function seedReviewPresentation() {
  if (window.localStorage.getItem(presentationDemoMarker)) return;
  const events = read<PlannerEvent[]>(keys.events, [], Array.isArray);
  const existing = events.find(event => event.id === eventAccessDemoId);
  if (!existing) return;
  const event = withReviewPresentation(existing);
  if (event === existing) return;
  writeDemoContent({ [keys.events]: events.map(item => item.id === event.id ? event : item) }, presentationDemoMarker);
  window.dispatchEvent(new Event("nxtevnt:planner-events-changed"));
}

const eventAccessDemoMarker = "nxtevnt.planner.event-access-content.v1";
const eventReviewMarker = "nxtevnt.planner.round-five-review.v1";
const reviewBudgetGroupsMarker = "nxtevnt.planner.review-budget-groups.v1";

function refreshReviewBudgetGroups(today: string) {
  if (window.localStorage.getItem(reviewBudgetGroupsMarker)) return;
  const budget = read<BudgetStore>(keys.budget, { groups: [], items: [], deletedLegacyIds: [] }, value => object(value) && Array.isArray(value.groups) && Array.isArray(value.items));
  const demo = buildBusinessDemoContent(today);
  const groups = [...budget.groups];
  let changed = false;
  const items = budget.items.map(item => {
    const currentGroup = budget.groups.find(group => group.id === item.groupId);
    if (!item.eventId || item.groupId !== reviewGeneralBudgetGroupId(item.eventId) || currentGroup?.name !== reviewGeneralBudgetGroupName) return item;
    const sample = demo.items.find(entry => entry.id === item.id && entry.eventId === item.eventId && entry.name === item.name);
    const sampleGroup = demo.groups.find(group => group.id === sample?.groupId);
    if (!sampleGroup) return item;

    const existing = groups.find(group => group.eventId === item.eventId && group.currency === item.currency && (group.id === sampleGroup.id || group.name.toLowerCase() === sampleGroup.name.toLowerCase()));
    const target = existing ?? {
      ...sampleGroup,
      id: groups.some(group => group.id === sampleGroup.id) ? crypto.randomUUID() : sampleGroup.id,
      currency: item.currency,
      createdAt: currentGroup.createdAt,
    };
    if (!existing) groups.push(target);
    changed = true;
    return { ...item, groupId: target.id };
  });
  writeDemoContent(changed ? { [keys.budget]: { ...budget, groups, items } } : {}, reviewBudgetGroupsMarker);
  if (changed) window.dispatchEvent(new Event("nxtevnt:planner-budget-changed"));
}

function refreshStaffPayroll(today: string) {
  const marker="nxtevnt.planner.staff-payroll-review.v1";
  if(window.localStorage.getItem(marker))return;
  const business=read<BusinessWorkspace>(keys.business,{vendors:[],vendorReviews:[],staff:{},checkIns:[],reviewRequests:[],lessons:[]},object);
  const demo=buildBusinessDemoContent(today),staff={...business.staff};
  for(const [id,detail] of Object.entries(demo.business.staff)) {
    if(staff[id]&&!staff[id].payroll)staff[id]={...staff[id],payroll:detail.payroll};
  }
  writeDemoContent({[keys.business]:{...business,staff}},marker);
  window.dispatchEvent(new Event("nxtevnt:business-workspace-changed"));
}

function refreshReviewSamples(today: string) {
  if (window.localStorage.getItem(eventReviewMarker)) return;
  const events = read<PlannerEvent[]>(keys.events, [], Array.isArray);
  const budget = read<BudgetStore>(keys.budget, { groups: [], items: [], deletedLegacyIds: [] }, value => object(value) && Array.isArray(value.groups) && Array.isArray(value.items));
  const demo = buildBusinessDemoContent(today);
  const updatedEvents = events.map(event => {
    if (event.id === reviewExpiryEventId && event.expiresAt === undefined) return { ...event, expiresAt: reviewEventExpiry(event.date) };
    return withReviewAsoEbi(event, today);
  });
  if (!updatedEvents.some(event => event.id === collectReviewEventId)) {
    const event = demo.events.find(event => event.id === collectReviewEventId);
    if (event) {
      const client = read<PlannerClient[]>(keys.clients, [], Array.isArray).find(client => client.id === event.clientId);
      updatedEvents.push({ ...event, clientId: client?.id, clientName: client?.name ?? "", prospect: undefined });
    }
  }
  const items = budget.items.map(item => {
    if (item.id !== reviewBookingItemId || !/^Eden Bloom Styling(?: · Sample)?$/.test(item.vendor) ||
      !item.vendorContact || item.vendorContact.phone || item.vendorContact.whatsapp) return item;
    return { ...item, vendorContact: { ...item.vendorContact, phone: reviewBookingPhone, whatsapp: reviewBookingPhone } };
  });
  const demoPayment = demo.items.find(item => item.id === reviewUnbookedItemId);
  const paymentGroup = budget.groups.find(group => group.id === demoPayment?.groupId) ?? budget.groups.find(group => group.id === reviewGeneralBudgetGroupId(eventAccessDemoId));
  if (events.some(event => event.id === eventAccessDemoId && !event.cancelledAt) && paymentGroup && demoPayment?.paymentDate && !items.some(item => item.id === reviewUnbookedItemId)) {
    items.push(reviewUnbookedPayment(paymentGroup, demoPayment.paymentDate));
  }
  writeDemoContent({ [keys.events]: updatedEvents, [keys.budget]: { ...budget, items } }, eventReviewMarker);
  window.dispatchEvent(new Event("nxtevnt:planner-events-changed"));
  window.dispatchEvent(new Event("nxtevnt:planner-budget-changed"));
}

export function seedEventAccessDemoContent(today = new Date().toLocaleDateString("sv-SE", { timeZone: "Africa/Lagos" })) {
  if (typeof window === "undefined" || process.env.NEXT_PUBLIC_BUSINESS_DEMO_CONTENT === "off" || window.sessionStorage.getItem("nxtevnt.planner.staff-id")) return;
  if (window.localStorage.getItem(eventAccessDemoMarker)) { seedReviewAgenda(); seedReviewPresentation(); return; }
  const demo = buildBusinessDemoContent(today);
  const events = read<PlannerEvent[]>(keys.events, [], Array.isArray);
  const existing = events.find(event => event.id === eventAccessDemoId);
  // Respect a review event removed from an already-populated workspace.
  if (!existing && window.localStorage.getItem(businessDemoMarker) === "done") return;
  const event = populateEventAccessDemo(existing ?? demo.events.find(event => event.id === eventAccessDemoId)!, today);
  if (event === existing) {
    window.localStorage.setItem(eventAccessDemoMarker, "done");
    seedReviewAgenda();
    seedReviewPresentation();
    return;
  }
  const values: Record<string, unknown> = {
    [keys.events]: existing ? events.map(item => item.id === event.id ? event : item) : [...events, event],
    [keys.clients]: append(read<PlannerClient[]>(keys.clients, [], Array.isArray), demo.clients.filter(client => client.id === event.clientId)),
    [keys.team]: append(read<PlannerTeamMember[]>(keys.team, [], Array.isArray), demo.members.slice(0, 3)),
  };
  writeDemoContent(values, eventAccessDemoMarker);
  seedReviewAgenda();
  seedReviewPresentation();
  for (const name of ["planner-events", "planner-clients", "planner-team"]) window.dispatchEvent(new Event(`nxtevnt:${name}-changed`));
}

/** One additive, retry-safe population of the prototype. Never spends credits or sends messages. */
export function seedBusinessDemoContent(today = new Date().toLocaleDateString("sv-SE", { timeZone: "Africa/Lagos" })) {
  if (typeof window === "undefined" || process.env.NEXT_PUBLIC_BUSINESS_DEMO_CONTENT === "off" || window.sessionStorage.getItem("nxtevnt.planner.staff-id")) return false;
  if (window.localStorage.getItem(businessDemoMarker) === "done") {
    refreshReviewSamples(today);
    refreshStaffPayroll(today);
    refreshReviewBudgetGroups(today);
    const business = read<Partial<BusinessWorkspace>>(keys.business, {}, object);
    if (business.vendorReviews?.some(review => review.id.startsWith("business-demo:vendor-review-") && !review.eventId && !review.eventName)) {
      const samples = new Map(buildBusinessDemoContent(today).business.vendorReviews.map(review => [review.id, review]));
      const events = read<PlannerEvent[]>(keys.events, [], Array.isArray);
      const vendorReviews = business.vendorReviews.map(review => {
        const sample = samples.get(review.id);
        if (review.eventId || review.eventName || !sample) return review;
        return { ...review, eventId: sample.eventId, eventName: events.find(event => event.id === sample.eventId)?.name ?? sample.eventName };
      });
      window.localStorage.setItem(keys.business, JSON.stringify({ ...business, vendorReviews }));
      window.dispatchEvent(new Event("nxtevnt:business-workspace-changed"));
    }
    let profile = getPlannerProfile();
    // Refresh only the untouched, explicitly synthetic bank fixture.
    const sample = profile.accounts.find(account => account.id === "business-demo:account-gtbank" && account.bank === "GTBank" && account.number === "0000004821" && account.verification === "pending");
    if (sample) {
      profile = { ...profile, accounts: profile.accounts.map(account => account.id === sample.id ? { ...account, verification: "verified" as const, isDefault: !profile.accounts.some(other => other.id !== sample.id && other.currency === "NGN" && other.verification === "verified" && other.isDefault) } : account) };
      window.localStorage.setItem(keys.profile, JSON.stringify(profile));
      window.dispatchEvent(new Event("nxtevnt:planner-business-changed"));
    }
    if (profile.reviews.some(review => review.id.startsWith("business-demo:client-review-") && !review.eventName)) {
      const samples = new Map(buildBusinessDemoContent(today).profileReviews.map(review => [review.id, review]));
      const events = read<PlannerEvent[]>(keys.events, [], Array.isArray);
      const reviews = profile.reviews.map(review => {
        const sample = samples.get(review.id);
        const event = events.find(event => event.id === sample?.eventId);
        if (!sample || review.eventName) return review;
        return { ...sample, ...review, eventName: event?.name ?? sample.eventName, eventDate: event?.date ?? sample.eventDate };
      });
      window.localStorage.setItem(keys.profile, JSON.stringify({ ...profile, reviews }));
      window.dispatchEvent(new Event("nxtevnt:planner-business-changed"));
    }
    return false;
  }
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
    [keys.events]: append(events.map(event => withReviewAsoEbi(event, today)), demo.events.map(event => withReviewPresentation(withReviewAgenda(event)))), [keys.clients]: append(clients, demo.clients), [keys.team]: append(members, demo.members), [keys.business]: nextBusiness,
    [keys.profile]: { ...profile, accounts: append(profile.accounts, accounts), reviews: append(profile.reviews, demo.profileReviews), booking: { ...profile.booking, blockedDates: [...new Set([...profile.booking.blockedDates, ...demo.blockedDates])].sort() } },
    [keys.budget]: { ...budget, groups: append(budget.groups, demo.groups), items: append(budget.items, demo.items) },
    [keys.inquiries]: append(inquiries, demo.inquiries), [keys.replies]: append(replies, demo.replies), [keys.templates]: append(templates, [demo.questionnaire]),
    [eventReviewMarker]: true,
    [reviewBudgetGroupsMarker]: true,
    ["nxtevnt.planner.staff-payroll-review.v1"]: true,
  };
  writeDemoContent(values, businessDemoMarker);
  for (const event of ["nxtevnt:planner-events-changed", "nxtevnt:planner-clients-changed", "nxtevnt:planner-team-changed", "nxtevnt:business-workspace-changed", "nxtevnt:planner-business-changed", "nxtevnt:planner-budget-changed", "nxtevnt:vendor-replies-changed", "nxtevnt:questionnaire-templates-changed"]) window.dispatchEvent(new Event(event));
  return true;
}

function writeDemoContent(values: Record<string, unknown>, marker: string) {
  const snapshots = new Map(Object.keys(values).map(key => [key, window.localStorage.getItem(key)]));
  const touched: string[] = [];
  try {
    for (const [key, value] of Object.entries(values)) {
      window.localStorage.setItem(key, JSON.stringify(value));
      touched.push(key);
    }
    window.localStorage.setItem(marker, "done");
  } catch (problem) {
    for (const key of touched.reverse()) {
      const previous = snapshots.get(key);
      try {
        if (previous == null) window.localStorage.removeItem(key);
        else window.localStorage.setItem(key, previous);
      } catch { /* Preserve recoverable original values if storage becomes unavailable. */ }
    }
    throw problem;
  }
}
