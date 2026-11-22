import type { PlannerEvent } from "./planner-events";
export type ControlStatus = "fine" | "watching" | "help-now";
export type ControlCrew = { id: string; name: string; phone: string; company: string };
export type ControlContact = { id: string; name: string; role: string; phone: string };
export type ControlPointPerson = { crewId?: string; name: string; phone: string };
export type ControlArea = { id: string; title: string; detail: string; crewIds: string[]; escalationName: string; escalationPhone: string; status?: ControlStatus; note: string; updatedAt?: string; updatedBy?: string; shown?: boolean; pinned?: boolean; pointPerson?: ControlPointPerson; backup?: string; contacts?: ControlContact[]; plan?: string; readyOverride?: boolean };
export type ControlActivity = { id: string; areaId: string; areaTitle: string; status: ControlStatus; note: string; by: string; at: string };
export type EventControlRoomData = { areas: ControlArea[]; crew: ControlCrew[]; activity: ControlActivity[]; token: string; shared: boolean; accessMode?: "public" | "passcode"; passcodeHash?: string; passcodeSalt?: string; stopsAt?: string };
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
  const names = ["Guests & gate", "Venue & power", "Food & drinks", "Security", "Seating & ushers", "Vendors arriving"];
  return { ...event, controlRoom: { ...eventControlRoom(event), areas: names.map((title, i) => ({ id: crypto.randomUUID(), title, detail: "", crewIds: [], escalationName: "", escalationPhone: "", note: "", shown: true, pinned: i === 0 })) } };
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
  const next = { ...area, title: area.title.trim(), crewIds: [...new Set(area.crewIds)], status: previous?.status, note: previous?.note || "", updatedAt: previous?.updatedAt, updatedBy: previous?.updatedBy };
  const areas = previous ? room.areas.map(item => item.id === area.id ? next : item) : [...room.areas, next];
  return { ...event, controlRoom: { ...room, areas: [...areas.filter(post => post.pinned), ...areas.filter(post => !post.pinned)] } };
}
export function saveControlPost(event: PlannerEvent, area: ControlArea): PlannerEvent {
  editable(event); let room = eventControlRoom(event);
  const point = controlPostPoint(room, area), contacts = controlPostContacts(area), plan = controlPostPlan(area);
  if (contacts.length > 3 || new Set(contacts.map(contact => contact.id)).size !== contacts.length) throw Error("Keep up to three contacts per post.");
  if (contacts.some(contact => !contact.name.trim() || !/^\+?[\d ()-]{5,}$/.test(contact.phone))) throw Error("Add a contact name and a valid phone number.");
  if (point.name.length > 80 || point.phone && !/^\+?[\d ()-]{5,}$/.test(point.phone)) throw Error("Check the point person’s name and phone.");
  if ((area.backup || "").length > 120 || plan.length > 2000) throw Error("Keep the backup within 120 characters and the plan within 2,000 characters.");
  let crewIds = area.crewIds;
  if (point.crewId) {
    if (!room.crew.some(person => person.id === point.crewId)) throw Error("Choose a current crew member.");
    crewIds = [...new Set([point.crewId, ...crewIds.filter(id => id !== `post:${area.id}`)])];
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
export function shareControlRoom(event: PlannerEvent, enabled: boolean, rotate = false): PlannerEvent {
  editable(event); const room = eventControlRoom(event);
  if (enabled && !room.areas.some(area => area.shown !== false && area.title.trim())) throw Error("Add at least one shown post before going live.");
  if (enabled && room.stopsAt && (!Number.isFinite(Date.parse(room.stopsAt)) || Date.parse(room.stopsAt) <= Date.now())) throw Error("Choose a link stop time in the future.");
  if (enabled && room.accessMode === "passcode" && (!room.passcodeHash || !room.passcodeSalt)) throw Error("Set a passcode before going live.");
  return { ...event, controlRoom: { ...room, shared: enabled, token: rotate || !room.token ? crypto.randomUUID() : room.token } };
}
export type ControlLinkSettings = Pick<EventControlRoomData, "accessMode" | "passcodeHash" | "passcodeSalt" | "stopsAt">;
export function saveControlLink(event: PlannerEvent, settings: ControlLinkSettings): PlannerEvent {
  editable(event);
  if (settings.accessMode !== "public" && settings.accessMode !== "passcode") throw Error("Choose Public or Passcode.");
  if (!settings.stopsAt || !Number.isFinite(Date.parse(settings.stopsAt)) || Date.parse(settings.stopsAt) <= Date.now()) throw Error("Choose a link stop time in the future.");
  if (settings.accessMode === "passcode" && (!/^[a-f0-9]{64}$/.test(settings.passcodeHash || "") || !settings.passcodeSalt)) throw Error("Set a passcode of at least six characters.");
  return { ...event, controlRoom: { ...eventControlRoom(event), ...settings, ...(settings.accessMode === "public" ? { passcodeHash: undefined, passcodeSalt: undefined } : {}) } };
}
export function reportControlStatus(event: PlannerEvent, token: string, crewId: string, areaId: string, status: ControlStatus, note: string, at = new Date().toISOString(), passcodeProof?: string): PlannerEvent {
  editable(event); const room = eventControlRoom(event), person = room.crew.find(person => person.id === crewId), area = room.areas.find(area => area.id === areaId);
  if (!controlRoomLive(room) || !token || room.token !== token) throw Error("This crew link is closed. Ask the planner for a current link.");
  if (room.accessMode === "passcode" && (!passcodeProof || passcodeProof !== room.passcodeHash)) throw Error("Enter the current crew passcode.");
  if (!person || !area?.crewIds.includes(crewId) || area.shown === false) throw Error("Choose your name. You can report on the shown posts assigned to you.");
  if (!["fine", "watching", "help-now"].includes(status) || note.length > 500) throw Error("Choose a status and keep the note within 500 characters.");
  return { ...event, controlRoom: { ...room, areas: room.areas.map(item => item.id === areaId ? { ...item, status, note: note.trim(), updatedAt: at, updatedBy: person.name } : item), activity: [{ id: crypto.randomUUID(), areaId, areaTitle: area.title, status, note: note.trim(), by: person.name, at }, ...room.activity].slice(0, 200) } };
}
