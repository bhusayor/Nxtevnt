import type { EventItem, PlannerEvent } from "./planner-events";

/** Fictional, in-memory review data. Never written to the planner event store. */
export function decisionDemo(event: PlannerEvent): PlannerEvent {
  function entry(id: string, title: string, category: NonNullable<EventItem["decisionCategory"]>, day: string, state: "approved-by-client" | "awaiting-confirmation" | "awaiting-planner", extras: Partial<EventItem> = {}): EventItem {
    const at = `${day}T12:00:00Z`;
    return { id, title, decisionCategory: category, done: state === "approved-by-client", decisionSource: { kind: "manual", id }, decisionRecord: { decidedBy: "client", name: "Adaeze", method: "in-app", decidedOn: day, recordedAt: at, recordedBy: "Temilade" }, designApproval: { mode: "client", state, by: state === "awaiting-planner" ? "Adaeze" : "Temilade", at, decisionId: id, revision: id, ...(state === "approved-by-client" ? { confirmedBy: "Adaeze", confirmedAt: at } : { requestedAt: at, delivery: "local-preview" }) }, ...extras };
  }
  const decorImage = "/images/auth/wedding-reception.jpg";
  const proposal = entry("example-proposal", "Proposal “As discussed” chosen — ₦84,200,000", "Budget", "2026-11-03", "approved-by-client", { decisionSource: { kind: "proposal", id: "example-proposal-source" } });
  const decor = entry("example-decor-original", "Reception décor: option B — gold & ivory", "Design", "2026-10-12", "approved-by-client", { image: decorImage, decisionSource: { kind: "moodboard", id: "example-decor-photo" } });
  const changedDate = entry("example-date-original", "White wedding on 10 December", "Venue & dates", "2026-10-02", "approved-by-client");
  const movedDate = entry("example-date-new", "White wedding moved to 17 December", "Venue & dates", "2026-11-08", "approved-by-client", { supersedesDecisionId: changedDate.id });
  const guests = entry("example-guests", "Guest count locked at 450", "Guests", "2026-11-06", "awaiting-confirmation", { decisionRecord: { decidedBy: "someone-else", name: "Mrs Okoro (client’s mother)", method: "in-person", decidedOn: "2026-11-06", recordedAt: "2026-11-06T12:00:00Z", recordedBy: "Temilade", note: "Adaeze: “We had discussed 400. Can we revisit this?”" } });
  const vendor = entry("example-vendor", "Bloomhouse NG for florals (over two other quotes)", "Vendors", "2026-11-07", "awaiting-confirmation", { decisionRecord: { decidedBy: "on-behalf", name: "Temilade", method: "whatsapp", decidedOn: "2026-11-06", recordedAt: "2026-11-07T12:00:00Z", recordedBy: "Temilade" } });
  const programme = entry("example-programme", "No first dance — couple’s entrance with the live band", "Programme", "2026-11-09", "awaiting-confirmation", { decisionRecord: { decidedBy: "on-behalf", name: "Temilade", method: "call", decidedOn: "2026-11-09", recordedAt: "2026-11-09T12:00:00Z", recordedBy: "Temilade" } });
  const cake = entry("example-cake", "Cake: three tiers instead of two", "Design", "2026-11-11", "awaiting-planner", { decisionRecord: { decidedBy: "client", name: "Adaeze", method: "in-app", decidedOn: "2026-11-11", recordedAt: "2026-11-11T12:00:00Z", recordedBy: "Adaeze", note: "My aunties are coming from London — I’d like it to look grander." } });
  const change = entry("example-decor-change", "Reception décor: add blush pink accents to the gold & ivory", "Design", "2026-11-12", "awaiting-planner", { image: decorImage, supersedesDecisionId: decor.id, decisionSource: decor.decisionSource, decisionRecord: { decidedBy: "client", name: "Adaeze", method: "in-app", decidedOn: "2026-11-12", recordedAt: "2026-11-12T12:00:00Z", recordedBy: "Adaeze" } });
  return { ...event, id: `decision-demo:${event.id}`, name: "Adaeze & Chidi · Team demo", clientName: "Adaeze", cancelledAt: undefined, pinnedDecisionIds: [proposal.id], sections: { ...event.sections, moodboard: [], decisions: [changedDate, decor, proposal, guests, vendor, movedDate, programme, cake, change] } };
}
