import type { PlannerEvent } from "./planner-events";
import { buildControlDayReview, type ControlDayReview } from "./control-day-review";
export type ControlStatus = "fine" | "watching" | "help-now";
export type ControlCrew = { id: string; name: string; phone: string; company: string };
export type ControlContact = { id: string; name: string; role: string; phone: string };
export type ControlPointPerson = { crewId?: string; name: string; phone: string };
export type ControlArea = { id: string; title: string; detail: string; crewIds: string[]; escalationName: string; escalationPhone: string; status?: ControlStatus; note: string; updatedAt?: string; updatedBy?: string; shown?: boolean; pinned?: boolean; pointPerson?: ControlPointPerson; backup?: string; contacts?: ControlContact[]; plan?: string; readyOverride?: boolean; suggestionId?: string; helpOwner?: string };
export type ControlActivity = { id: string; areaId: string; areaTitle: string; status: ControlStatus; note: string; by: string; at: string; action?: "help-claimed" | "help-resolved" } | { id: string; kind: "joined"; crewId: string; by: string; at: string };
export type EventControlRoomData = { areas: ControlArea[]; crew: ControlCrew[]; activity: ControlActivity[]; token: string; shared: boolean; accessMode?: "public" | "passcode"; passcodeHash?: string; passcodeSalt?: string; stopsAt?: string; startedAt?: string; pausedAt?: string; pausedMs?: number; dayReview?: ControlDayReview };
export const controlPostSuggestions = [
  { id: "gate", title: "Guests & gate", essential: true },
  { id: "venue", title: "Venue & power", essential: true },
  { id: "food", title: "Food & drinks", essential: true },
  { id: "security", title: "Security", essential: true },
  { id: "seating", title: "Seating & ushers", essential: true },
  { id: "vendors", title: "Vendors arriving", essential: true },
  { id: "programme", title: "Programme & MC" },
  { id: "family", title: "Couple & family" },
  { id: "transport", title: "Transport & parking" },
  { id: "cash", title: "Cash" },
  { id: "photo", title: "Photo & video" },
  { id: "music", title: "Music & entertainment" },
  { id: "decor", title: "Décor & flowers" },
  { id: "lighting", title: "Lighting & sound" },
  { id: "weather", title: "Weather backup" },
  { id: "first-aid", title: "First aid" },
] satisfies { id: string; title: string; essential?: boolean }[];

const samePostTitle = (a: string, b: string) => a.trim().localeCompare(b.trim(), undefined, { sensitivity: "base" }) === 0;
export const hasControlPost = (room: EventControlRoomData, suggestion: { id: string; title: string }) => room.areas.some(post => post.suggestionId === suggestion.id || samePostTitle(post.title, suggestion.title));
export const controlGatePost = (room: EventControlRoomData) => room.areas.find(post => post.shown !== false && (post.suggestionId === "gate" || samePostTitle(post.title, "Guests & gate")));
export const isControlTeamMember = (id: string) => id.startsWith("team:");
export const controlCrewOnBoard = (room: EventControlRoomData, person: ControlCrew) =>
  (!person.id.startsWith("post:") && !isControlTeamMember(person.id)) || room.areas.some(post => post.shown !== false && post.crewIds.includes(person.id));
export const controlStatusNames: Record<ControlStatus, string> = { fine: "Fine", watching: "Watching", "help-now": "Help now" };
export const eventControlRoom = (event: Pick<PlannerEvent, "controlRoom">): EventControlRoomData => event.controlRoom || { areas: [], crew: [], activity: [], token: "", shared: false };
function editable(event: PlannerEvent) { if (event.cancelledAt || event.stage === "prospect" || event.tier !== "premium") throw Error("Control room is available on active Premium events."); }
export function controlPostPoint(room: EventControlRoomData, area: ControlArea): ControlPointPerson {
  if (area.pointPerson) {
    const current = room.crew.find(person => person.id === area.pointPerson?.crewId);
    return current ? { crewId: current.id, name: current.name, phone: current.phone } : area.pointPerson;
  }
  const crew = room.crew.find(person => person.id === area.crewIds[0]);
  return { crewId: crew?.id, name: crew?.name || "", phone: crew?.phone || "" };
}
export function controlPostContacts(area: ControlArea): ControlContact[] {
  return area.contacts ?? (area.escalationName || area.escalationPhone ? [{ id: `legacy:${area.id}`, name: area.escalationName, role: "Escalation contact", phone: area.escalationPhone }] : []);
}
export const controlPostPlan = (area: ControlArea) => area.plan ?? area.detail;
export function controlPostReady(room: EventControlRoomData, area: ControlArea) {
  return area.readyOverride ?? Boolean(controlPostPoint(room, area).name.trim() && controlPostContacts(area).some(contact => contact.name.trim() && contact.phone.trim()) && controlPostPlan(area).trim());
}
export const controlRoomReady = (room: EventControlRoomData) => room.areas.length > 0 && room.areas.filter(area => area.shown !== false).every(area => controlPostReady(room, area));
export function setUpControlRoom(event: PlannerEvent): PlannerEvent {
  editable(event); if (eventControlRoom(event).areas.length) return event;
  return addControlPosts(event, controlPostSuggestions.filter(post => post.essential).map(post => post.id));
}
export function addControlPosts(event: PlannerEvent, suggestionIds: readonly string[], customTitle = ""): PlannerEvent {
  editable(event);
  const room = eventControlRoom(event);
  const selections = controlPostSuggestions.filter(post => suggestionIds.includes(post.id) && !hasControlPost(room, post));
  const custom = customTitle.trim();
  if (custom.length > 100) throw Error("Name this post in 100 characters or fewer.");
  if (custom && [...room.areas, ...selections].some(post => samePostTitle(post.title, custom))) throw Error("A post with that name is already on the board.");
  const posts = selections.map(post => ({ title: post.title, suggestionId: post.id, pinned: post.id === "gate" }));
  const added: ControlArea[] = [...posts, ...(custom ? [{ title: custom }] : [])].map(post => ({
    id: crypto.randomUUID(), detail: "", crewIds: [], escalationName: "", escalationPhone: "", note: "", shown: true, ...post,
  }));
  if (!added.length) return event;
  const areas = [...room.areas, ...added];
  return { ...event, controlRoom: { ...room, areas: [...areas.filter(post => post.pinned), ...areas.filter(post => !post.pinned)] } };
}
export function saveControlCrew(event: PlannerEvent, crew: ControlCrew): PlannerEvent {
  editable(event); const room = eventControlRoom(event);
  if (!crew.name.trim() || crew.name.length > 80) throw Error("Add a crew member’s name, up to 80 characters.");
  if (crew.phone && !/^\+?[\d ()-]{5,}$/.test(crew.phone)) throw Error("Check the crew phone number.");
  const next = { ...crew, name: crew.name.trim(), phone: crew.phone.trim(), company: crew.company.trim() };
  return { ...event, controlRoom: { ...room, crew: room.crew.some(person => person.id === crew.id) ? room.crew.map(person => person.id === crew.id ? next : person) : [...room.crew, next] } };
}
export function saveControlArea(event: PlannerEvent, area: ControlArea): PlannerEvent {
  editable(event); const room = eventControlRoom(event), previous = room.areas.find(item => item.id === area.id);
  if (!area.title.trim() || area.title.length > 100) throw Error("Name this post in 100 characters or fewer.");
  if (area.crewIds.some(id => !room.crew.some(person => person.id === id))) throw Error("Choose crew members from the roster.");
  if (area.escalationPhone && !/^\+?[\d ()-]{5,}$/.test(area.escalationPhone)) throw Error("Check the escalation phone number.");
  const next = { ...area, title: area.title.trim(), crewIds: [...new Set(area.crewIds)], status: previous?.status, note: previous?.note || "", updatedAt: previous?.updatedAt, updatedBy: previous?.updatedBy, helpOwner: previous?.helpOwner };
  const areas = previous ? room.areas.map(item => item.id === area.id ? next : item) : [...room.areas, next];
  return { ...event, controlRoom: { ...room, areas: [...areas.filter(post => post.pinned), ...areas.filter(post => !post.pinned)] } };
}
export function renameControlPost(event: PlannerEvent, id: string, title: string): PlannerEvent {
  editable(event);
  const room = eventControlRoom(event);
  const post = room.areas.find(area => area.id === id);
  if (!post) throw Error("This post is no longer available.");
  const name = title.trim();
  if (post.title === name) return event;
  if (!name || name.length > 100) throw Error("Name this post in 100 characters or fewer.");
  const original = controlPostSuggestions.find(suggestion => suggestion.id === post.suggestionId || samePostTitle(suggestion.title, post.title));
  const reserved = controlPostSuggestions.find(suggestion => samePostTitle(suggestion.title, name));
  if (room.areas.some(area => area.id !== id && samePostTitle(area.title, name)) || (reserved && reserved.id !== original?.id && hasControlPost(room, reserved))) {
    throw Error("A post with that name is already on the board.");
  }
  return saveControlArea(event, { ...post, title: name, suggestionId: original?.id ?? reserved?.id });
}
export function saveControlPost(event: PlannerEvent, area: ControlArea, teamMember?: ControlCrew): PlannerEvent {
  editable(event); let room = eventControlRoom(event);
  if (teamMember && isControlTeamMember(teamMember.id) && teamMember.id === area.pointPerson?.crewId) {
    room = { ...room, crew: [...room.crew.filter(person => person.id !== teamMember.id), teamMember] };
  }
  const point = controlPostPoint(room, area), contacts = controlPostContacts(area), plan = controlPostPlan(area);
  if (contacts.length > 3 || new Set(contacts.map(contact => contact.id)).size !== contacts.length) throw Error("Keep up to three contacts per post.");
  if (contacts.some(contact => !contact.name.trim() || !/^\+?[\d ()-]{5,}$/.test(contact.phone))) throw Error("Add a contact name and a valid phone number.");
  if (point.name.length > 80 || point.phone && !/^\+?[\d ()-]{5,}$/.test(point.phone)) throw Error("Check the point person’s name and phone.");
  if ((area.backup || "").length > 120 || plan.length > 2000) throw Error("Keep the backup within 120 characters and the plan within 2,000 characters.");
  let crewIds = area.crewIds;
  if (point.crewId) {
    if (!room.crew.some(person => person.id === point.crewId)) throw Error("Choose a current crew member.");
    const previousPoint = room.areas.find(post => post.id === area.id);
    const previousPointId = previousPoint?.pointPerson?.crewId ?? previousPoint?.crewIds[0];
    crewIds = [...new Set([point.crewId, ...crewIds.filter(id => id !== previousPointId && id !== `post:${area.id}`)])];
  } else if (point.name.trim()) {
    const person: ControlCrew = { id: `post:${area.id}`, name: point.name.trim(), phone: point.phone.trim(), company: "External crew · No account" };
    room = { ...room, crew: [...room.crew.filter(item => item.id !== person.id), person] };
    crewIds = [person.id];
  } else crewIds = [];
  return saveControlArea({ ...event, controlRoom: room }, { ...area, crewIds, pointPerson: { ...point, name: point.name.trim(), phone: point.phone.trim() }, contacts: contacts.map(contact => ({ ...contact, name: contact.name.trim(), role: contact.role.trim(), phone: contact.phone.trim() })), plan: plan.trim(), backup: area.backup?.trim(), escalationName: contacts[0]?.name || "", escalationPhone: contacts[0]?.phone || "" });
}
export function removeControlArea(event: PlannerEvent, id: string): PlannerEvent { editable(event); const room = eventControlRoom(event); return { ...event, controlRoom: { ...room, areas: room.areas.filter(area => area.id !== id) } }; }
export function patchControlPost(event: PlannerEvent, id: string, patch: Pick<Partial<ControlArea>, "shown" | "pinned" | "readyOverride">): PlannerEvent {
  editable(event); const room = eventControlRoom(event), area = room.areas.find(area => area.id === id);
  if (!area) throw Error("This post is no longer available.");
  return saveControlArea(event, { ...area, ...patch });
}
export function moveControlPost(event: PlannerEvent, id: string, direction: -1 | 1): PlannerEvent {
  editable(event); const room = eventControlRoom(event), areas = [...room.areas], index = areas.findIndex(area => area.id === id), next = index + direction;
  if (index < 0 || next < 0 || next >= areas.length || areas[index].pinned || areas[next].pinned) return event;
  [areas[index], areas[next]] = [areas[next], areas[index]];
  return { ...event, controlRoom: { ...room, areas } };
}
export const controlRoomLive = (room: EventControlRoomData, now = Date.now()) => room.shared && (!room.stopsAt || Date.parse(room.stopsAt) > now);
export const controlDayActive = (room: EventControlRoomData) => Boolean(room.token && (room.shared || room.pausedAt));

export function shareControlRoom(event: PlannerEvent, enabled: boolean, rotate = false): PlannerEvent {
  editable(event);
  const room = eventControlRoom(event);
  if (!enabled) return { ...event, controlRoom: { ...room, shared: false, startedAt: undefined, pausedAt: undefined, pausedMs: undefined } };
  const now = Date.now();
  if (!room.areas.some(area => area.shown !== false && area.title.trim())) throw Error("Add at least one shown post before going live.");
  if (room.stopsAt && (!Number.isFinite(Date.parse(room.stopsAt)) || Date.parse(room.stopsAt) <= now)) throw Error("Choose a link stop time in the future.");
  if (room.accessMode === "passcode" && (!room.passcodeHash || !room.passcodeSalt)) throw Error("Set a passcode before going live.");
  const continuing = controlDayActive(room);
  return { ...event, controlRoom: {
    ...room,
    shared: true,
    token: rotate || !continuing ? crypto.randomUUID() : room.token,
    startedAt: continuing ? room.startedAt : new Date(now).toISOString(),
    pausedAt: undefined,
    pausedMs: continuing ? (room.pausedMs || 0) + (room.pausedAt ? Math.max(0, now - Date.parse(room.pausedAt)) : 0) : 0,
    areas: continuing || !room.dayReview ? room.areas : room.areas.map(area => ({
      ...area, status: undefined, note: "", updatedAt: undefined, updatedBy: undefined, helpOwner: undefined,
    })),
    activity: continuing ? room.activity : room.activity.slice(0, 200),
  } };
}

export function pauseControlRoom(event: PlannerEvent, now = Date.now()): PlannerEvent {
  editable(event);
  const room = eventControlRoom(event);
  if (!controlRoomLive(room, now)) throw Error("This crew link is already closed.");
  return { ...event, controlRoom: { ...room, shared: false, pausedAt: new Date(now).toISOString() } };
}

export function endControlRoom(event: PlannerEvent, now = Date.now()): PlannerEvent {
  editable(event);
  const room = eventControlRoom(event);
  if (!controlDayActive(room)) throw Error("There is no live day to end.");
  return { ...event, controlRoom: {
    ...room, shared: false, startedAt: undefined, pausedAt: undefined, pausedMs: undefined,
    dayReview: buildControlDayReview(room, now),
  } };
}
export type ControlLinkSettings = Pick<EventControlRoomData, "accessMode" | "passcodeHash" | "passcodeSalt" | "stopsAt">;
export function saveControlLink(event: PlannerEvent, settings: ControlLinkSettings): PlannerEvent {
  editable(event);
  const now = Date.now();
  if (settings.accessMode !== "public" && settings.accessMode !== "passcode") throw Error("Choose Public or Passcode.");
  if (!settings.stopsAt || !Number.isFinite(Date.parse(settings.stopsAt)) || Date.parse(settings.stopsAt) <= now) throw Error("Choose a link stop time in the future.");
  if (settings.accessMode === "passcode" && (!/^[a-f0-9]{64}$/.test(settings.passcodeHash || "") || !settings.passcodeSalt)) throw Error("Set a passcode of at least six characters.");
  const room = eventControlRoom(event);
  const previousStop = room.stopsAt ? Date.parse(room.stopsAt) : now;
  const closedMs = room.shared && Number.isFinite(previousStop) ? Math.max(0, now - previousStop) : 0;
  return { ...event, controlRoom: { ...room, ...settings, pausedMs: (room.pausedMs || 0) + closedMs, ...(settings.accessMode === "public" ? { passcodeHash: undefined, passcodeSalt: undefined } : {}) } };
}
export function reportControlStatus(event: PlannerEvent, token: string, crewId: string, areaId: string, status: ControlStatus, note: string, at = new Date().toISOString(), passcodeProof?: string): PlannerEvent {
  const room = eventControlRoom(event), person = requireControlCrew(event, token, crewId, passcodeProof), area = room.areas.find(area => area.id === areaId);
  if (!area?.crewIds.includes(crewId) || area.shown === false) throw Error("Choose your name. You can report on the shown posts assigned to you.");
  if (!["fine", "watching", "help-now"].includes(status) || note.length > 500) throw Error("Choose a status and keep the note within 500 characters.");
  return recordControlStatus(event, area, status, note, person.name, at);
}
export function requireControlCrew(event: PlannerEvent, token: string, crewId: string, passcodeProof?: string) {
  editable(event);
  const room = eventControlRoom(event);
  if (!controlRoomLive(room) || !token || room.token !== token) throw Error("This crew link is closed. Ask the planner for a current link.");
  if (room.accessMode === "passcode" && (!passcodeProof || passcodeProof !== room.passcodeHash)) throw Error("Enter the current crew passcode.");
  const person = room.crew.find(person => person.id === crewId && controlCrewOnBoard(room, person));
  if (!person) throw Error("Choose your name. You can report on the shown posts assigned to you.");
  return person;
}
export function joinControlRoom(event: PlannerEvent, token: string, crewId: string, passcodeProof?: string): PlannerEvent {
  const person = requireControlCrew(event, token, crewId, passcodeProof), room = eventControlRoom(event);
  if (room.activity.some(item => "kind" in item && item.kind === "joined" && item.crewId === crewId && (!room.startedAt || item.at >= room.startedAt))) return event;
  const joined: ControlActivity = { id: crypto.randomUUID(), kind: "joined", crewId, by: person.name, at: new Date().toISOString() };
  return { ...event, controlRoom: { ...room, activity: [joined, ...room.activity] } };
}
export function recordControlStatus(event: PlannerEvent, area: ControlArea, status: ControlStatus, note: string, by: string, at = new Date().toISOString()): PlannerEvent {
  const room = eventControlRoom(event);
  const resolved = status === "fine" && (area.status === "help-now" || area.status === "watching");
  const activity: ControlActivity = { id: crypto.randomUUID(), areaId: area.id, areaTitle: area.title, status, note: note.trim(), by, at, action: resolved ? "help-resolved" : undefined };
  return { ...event, controlRoom: { ...room, areas: room.areas.map(item => item.id === area.id ? { ...item, status, note: note.trim(), updatedAt: at, updatedBy: by, helpOwner: status === "help-now" ? item.helpOwner : undefined } : item), activity: [activity, ...room.activity] } };
}
export function handleControlHelp(event: PlannerEvent, id: string, by: string, action: "claim" | "resolve"): PlannerEvent {
  editable(event);
  const room = eventControlRoom(event);
  const post = room.areas.find(area => area.id === id && area.shown !== false && area.status === "help-now");
  if (!controlRoomLive(room) || !post) throw Error("This request is no longer open.");
  if (action === "resolve") return recordControlStatus(event, post, "fine", "", by);
  if (post.helpOwner) throw Error(`${post.helpOwner} is already on this request.`);
  const activity: ControlActivity = { id: crypto.randomUUID(), areaId: id, areaTitle: post.title, status: "help-now", note: "", by, at: new Date().toISOString(), action: "help-claimed" };
  return { ...event, controlRoom: { ...room, areas: room.areas.map(area => area.id === id ? { ...area, helpOwner: by } : area), activity: [activity, ...room.activity] } };
}
