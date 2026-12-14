import type { PlannerEvent } from "./planner-events";
import type { GuestServiceKind } from "./guest-services";
import type { OptionalWorkspaceSection } from "./event-workspace-navigation";

export const guestAreas = [
  ["guests", "Guests"], ["website", "Website"], ["aso-ebi", "Aso ebi"],
  ["accommodation", "Accommodation"], ["visa-travel", "Visa & Travel"],
] as const;
export const planningAreas = [
  ["overview", "Event overview"], ["notes", "Notes & Decisions"], ["proposal", "Budget & proposals"],
  ["tasks", "Tasks"], ["moodboard", "Mood board"], ["files", "Files"], ["agenda", "Agenda & timelines"],
] as const;
export const controlRoomAreas = [["control-room", "Control room"]] as const;
export const eventAreas = [...guestAreas, ...planningAreas, ...controlRoomAreas] as const;
export type EventArea = typeof eventAreas[number][0];
export type AccessLevel = "none" | "view" | "full";
export type AreaAccess = Partial<Record<EventArea, AccessLevel>>;
export type EventActor = "planner" | "client" | `partner:${string}` | `staff:${string}`;
export type PartnerProfile = { accountId: string; name: string; business: string };
export type PartnerArchive = {
  options: { id: string; kind: GuestServiceKind; title: string; hotelName?: string; price: number; currency: string; paused: boolean }[];
  counts: { kind: GuestServiceKind; total: number; confirmed: number; pending?: number }[];
};
export type EventPartner = PartnerProfile & {
  id: string; token: string; role: "partner" | "collaborator"; status: "waiting" | "active" | "ended" | "cancelled";
  access: AreaAccess; invitedBy: string; from: "client" | "planner"; invitedAt: string; endedAt?: string; archive?: PartnerArchive;
};
export type AccessRequest = { area: EventArea; actor: EventActor; name: string; status: "pending" | "approved" | "declined"; at: string };
export type EventAccess = {
  planner: AreaAccess; partners: EventPartner[]; requests: AccessRequest[];
  staff?: Record<string, AreaAccess>;
};

const defaultAccess: EventAccess = { planner: {}, partners: [], requests: [] };
export const eventAccess = (event: PlannerEvent) => event.peopleAccess ?? defaultAccess;
export const areaName = (area: EventArea) => eventAreas.find(([key]) => key === area)![1];
export const accessLevelNames: Record<AccessLevel, string> = { none: "No access", view: "View only", full: "Full access" };
export const accessValues = ["none", "view", "full"] as const;
const areaList = new Intl.ListFormat("en-GB", { style: "long", type: "conjunction" });

export function partnerAccessSummary(grants: AreaAccess) {
  return (["full", "view"] as const).flatMap(level => {
    const areas = eventAreas.filter(([area]) => grants[area] === level).map(([, label]) => label);
    return areas.length ? [`${level === "full" ? "Full access to" : "View only on"} ${areaList.format(areas)}`] : [];
  }).join(" · ");
}
export const eventAreaAvailable = (event: PlannerEvent, area: EventArea) =>
  !["website", "aso-ebi", "accommodation", "visa-travel", "control-room"].includes(area) || event.tier === "premium";

export function actorPartner(event: PlannerEvent, actor: EventActor) {
  return actor.startsWith("partner:") ? eventAccess(event).partners.find(person => person.id === actor.slice(8)) : undefined;
}
export function getAreaAccess(event: PlannerEvent, actor: EventActor, area: EventArea): AccessLevel {
  if (area === "control-room" && actor !== "planner" && actor !== "client") return "none";
  if (area === "control-room" && !eventAreaAvailable(event, area)) return "none";
  if (actor === "client") return "full";
  if (!eventAreaAvailable(event, area)) return "none";
  if (actor === "planner") {
    const configured = eventAccess(event).planner[area];
    if (configured) return configured;
    if (area === "guests") return (event.guestWorkspace?.clientAccessLevel ?? 3) === 3 ? "full" : "view";
    return guestAreas.some(([key]) => key === area) ? "view" : "full";
  }
  if (actor.startsWith("staff:")) return eventAccess(event).staff?.[actor.slice(6)]?.[area] ?? "none";
  const partner = actorPartner(event, actor);
  return partner?.status === "active" ? partner.access[area] ?? "none" : "none";
}
export function assertAreaEdit(event: PlannerEvent, actor: EventActor, area: EventArea) {
  if (getAreaAccess(event, actor, area) !== "full") throw Error("Full access is required to make this change.");
}
export function accessName(event: PlannerEvent, actor: EventActor) {
  if (actor === "client") return event.clientName || "Client";
  if (actor === "planner") return "Planner";
  const partner = actorPartner(event, actor);
  return partner ? partner.business || partner.name : "Planner’s team";
}
export const accessRequestFor = (event: PlannerEvent, actor: EventActor, area: EventArea) =>
  eventAccess(event).requests.find(request => request.actor === actor && request.area === area);

export function requestAreaAccess(event: PlannerEvent, actor: EventActor, area: EventArea, name: string): PlannerEvent {
  if (event.cancelledAt || event.stage === "prospect" || actor === "client" || getAreaAccess(event, actor, area) !== "view") throw Error("This area is no longer available to request.");
  if (accessRequestFor(event, actor, area)?.status === "pending") return event;
  const access = eventAccess(event);
  return { ...event, peopleAccess: { ...access, requests: [
    { actor, area, name, status: "pending", at: new Date().toISOString() },
    ...access.requests.filter(request => request.area !== area || request.actor !== actor),
  ] } };
}

function enableGrantedTabs(event: PlannerEvent, grants: AreaAccess): PlannerEvent {
  const eligible: OptionalWorkspaceSection[] = ["guests", "agenda", "website", "aso-ebi", "accommodation", "visa-travel", "control-room"];
  const additions = eligible.filter(area => grants[area] && grants[area] !== "none");
  return additions.length ? { ...event, visibleTabs: [...new Set([...(event.visibleTabs ?? ["guests", "agenda"]), ...additions])] } : event;
}

export function setPlannerAreaAccess(event: PlannerEvent, area: EventArea, level: AccessLevel): PlannerEvent {
  const access = eventAccess(event);
  const next = enableGrantedTabs(event, { [area]: level });
  return {
    ...next,
    peopleAccess: { ...access, planner: { ...access.planner, [area]: level } },
    ...(area === "guests" && event.guestWorkspace ? { guestWorkspace: { ...event.guestWorkspace, clientAccessLevel: level === "full" ? 3 : 1 } } : {}),
  };
}
export function setStaffAccess(event: PlannerEvent, id: string, grants: AreaAccess): PlannerEvent {
  const access = eventAccess(event);
  return { ...event, peopleAccess: { ...access, staff: { ...access.staff, [id]: grants } } };
}

export function decideAreaAccess(event: PlannerEvent, request: AccessRequest, approve: boolean): PlannerEvent {
  const current = accessRequestFor(event, request.actor, request.area);
  if (current?.status !== "pending" || current.at !== request.at || approve && getAreaAccess(event, request.actor, request.area) === "none") {
    throw Error("This access request is no longer open.");
  }
  let next = event;
  if (approve) {
    if (request.actor === "planner") next = setPlannerAreaAccess(event, request.area, "full");
    else if (request.actor.startsWith("staff:")) {
      const id = request.actor.slice(6);
      next = setStaffAccess(event, id, { ...eventAccess(event).staff?.[id], [request.area]: "full" });
    } else {
      const person = actorPartner(event, request.actor);
      if (!person) throw Error("This person is no longer on the event.");
      next = editPartnerAccess(event, person.id, { ...person.access, [request.area]: "full" }, "client");
    }
  }
  const access = eventAccess(next);
  return { ...next, peopleAccess: { ...access, requests: access.requests.map(item => item === current ? { ...item, status: approve ? "approved" : "declined" } : item) } };
}

function validateGrants(event: PlannerEvent, grants: AreaAccess, actor: "planner" | "client") {
  const chosen: AreaAccess = {};
  for (const [key] of eventAreas) {
    const level = grants[key];
    if (!level || level === "none") continue;
    if (key === "control-room" || !eventAreaAvailable(event, key) || accessValues.indexOf(level) > accessValues.indexOf(getAreaAccess(event, actor, key))) {
      throw Error(`You can’t grant this level of ${areaName(key)} access.`);
    }
    chosen[key] = level;
  }
  if (!Object.keys(chosen).length) throw Error("Give this person access to at least one area.");
  return chosen;
}

export function inviteEventPartner(event: PlannerEvent, profile: PartnerProfile, grants: AreaAccess, actor: "planner" | "client", invitedBy: string, role: EventPartner["role"] = "partner"): PlannerEvent {
  if (event.cancelledAt || event.stage === "prospect") throw Error("Invites are available on active events.");
  if (!profile.accountId.trim() || !profile.name.trim()) throw Error("Choose an account.");
  const access = eventAccess(event);
  if (access.partners.some(person => person.accountId === profile.accountId && ["active", "waiting"].includes(person.status))) {
    throw Error("This person is already on the event or has a waiting invite.");
  }
  const person: EventPartner = {
    ...profile, id: crypto.randomUUID(), token: crypto.randomUUID(), role, status: "waiting",
    access: validateGrants(event, grants, actor), from: actor, invitedBy, invitedAt: new Date().toISOString(),
  };
  return { ...event, peopleAccess: { ...access, partners: [person, ...access.partners] } };
}

function replacePartner(event: PlannerEvent, partner: EventPartner) {
  const access = eventAccess(event);
  return { ...event, peopleAccess: { ...access, partners: access.partners.map(person => person.id === partner.id ? partner : person) } };
}

export function acceptPartnerInvite(event: PlannerEvent, token: string): PlannerEvent {
  const person = eventAccess(event).partners.find(person => person.token === token);
  if (!person || person.status !== "waiting" || event.cancelledAt) throw Error("This invitation is no longer available.");
  return replacePartner(event, { ...person, status: "active" });
}

function pausePartnerOptions(event: PlannerEvent, partnerId: string, areas?: AreaAccess): PlannerEvent {
  const data = event.guestServices;
  if (!data) return event;
  const options = data.options.map(option => option.addedBy === `partner:${partnerId}` && option.active && areas?.[option.kind] !== "full"
    ? { ...option, active: false, pausedByAccess: true }
    : option);
  return { ...event, guestServices: { ...data, options } };
}

export function editPartnerAccess(event: PlannerEvent, id: string, grants: AreaAccess, actor: "client" | "planner"): PlannerEvent {
  const person = eventAccess(event).partners.find(person => person.id === id);
  if (!person || !["waiting", "active"].includes(person.status) || actor === "planner" && (person.from !== "planner" || person.status !== "waiting")) {
    throw Error("Only the client can change access after the person joins.");
  }
  const access = validateGrants(event, grants, actor);
  return pausePartnerOptions(replacePartner(event, { ...person, access }), id, access);
}

export function endPartnerAccess(event: PlannerEvent, id: string, actor: "client" | "planner" | `partner:${string}`): PlannerEvent {
  const person = eventAccess(event).partners.find(person => person.id === id);
  if (!person || !["waiting", "active"].includes(person.status) ||
      (actor === "planner" && (person.status !== "waiting" || person.from !== "planner")) ||
      (actor !== "planner" && actor !== "client" && actor !== `partner:${id}`)) throw Error("This access can only be removed by the client or the invited person.");
  const endedAt = new Date().toISOString();
  if (person.status === "waiting") return replacePartner(event, { ...person, status: "cancelled", endedAt });
  const next = pausePartnerOptions(event, id);
  const authored = next.guestServices?.options.filter(option => option.addedBy === `partner:${id}`) ?? [];
  const authoredIds = new Set(authored.map(option => option.id));
  const requests = (next.guestServices?.requests ?? []).filter(item => authoredIds.has(item.optionId) || item.addedBy === `partner:${id}`);
  const kinds = [...new Set([...authored.map(option => option.kind), ...requests.map(item => item.kind)])];
  const archive: PartnerArchive = {
    options: authored.map(option => ({ id: option.id, kind: option.kind, title: option.title, hotelName: option.hotelName, price: option.rooms.length ? Math.min(...option.rooms.map(room => room.rate)) : option.price, currency: option.currency, paused: Boolean(option.pausedByAccess) })),
    counts: kinds.map(kind => {
      const related = requests.filter(item => item.kind === kind);
      const confirmed = (status: string) => ["Confirmed", "Collected", "Completed"].includes(status);
      return { kind, total: related.length, confirmed: related.filter(item => confirmed(item.status)).length, pending: related.filter(item => item.status !== "Cancelled" && !confirmed(item.status)).length };
    }),
  };
  const updated = replacePartner(next, { ...person, status: "ended", endedAt, archive });
  const access = eventAccess(updated);
  return { ...updated, peopleAccess: { ...access, requests: access.requests.filter(request => request.actor !== `partner:${id}` || request.status !== "pending") } };
}
