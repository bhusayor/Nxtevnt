import { assertAreaEdit, type EventActor } from "./event-access";
import type { BudgetAttachment } from "./planner-budget";
import type { PlannerEvent } from "./planner-events";

export const serviceKinds = ["aso-ebi", "accommodation", "visa-travel"] as const;
export type GuestServiceKind = typeof serviceKinds[number];
export type ServiceActor = EventActor;
export const serviceNames: Record<GuestServiceKind, string> = { "aso-ebi": "Aso ebi", accommodation: "Accommodation", "visa-travel": "Visa & Travel" };
export const serviceStatuses: Record<GuestServiceKind, readonly string[]> = {
  "aso-ebi": ["Reserved", "Paid · awaiting confirmation", "Confirmed", "Collected", "Cancelled"],
  accommodation: ["Requested", "Booked · awaiting confirmation", "Confirmed", "Cancelled"],
  "visa-travel": ["Submitted", "Payment confirmed", "In progress", "Completed", "Cancelled"],
};
export type ServiceRoom = { id: string; name: string; rate: number; total?: number };
export type GuestServiceOption = {
  id: string; kind: GuestServiceKind; title: string; description: string; mode: "managed" | "external";
  image?: string;
  hotelName?: string; stayStart?: string; stayEnd?: string; minNights?: number; maxNights?: number;
  addedBy?: ServiceActor; pausedByAccess?: boolean;
  url: string; price: number; currency: string; quantity?: number; rooms: ServiceRoom[];
  location: string; phone: string; cutoff: string; service: string; published: boolean; active: boolean;
  updatedAt: string; updatedBy: ServiceActor;
};
export type GuestServicePayment = { id: string; amount: number; receivedOn: string; reference: string };
export type GuestServiceRequest = {
  id: string; kind: GuestServiceKind; optionId: string; optionTitle: string; roomTypeId?: string;
  roomTypeName?: string; name: string; phone: string; email: string; quantity: number;
  arrival: string; departure: string; note: string; status: string; unitPrice: number; currency: string;
  addedBy?: ServiceActor | "guest"; source?: ServiceRequestSource; proof?: BudgetAttachment; guestCount?: number;
  payments: GuestServicePayment[]; receivedAt: string; updatedAt: string; updatedBy: ServiceActor | "guest";
};
export type GuestServices = { options: GuestServiceOption[]; requests: GuestServiceRequest[] };
export const offlineRequestSources = ["Phone", "WhatsApp", "In person", "Email", "Other"] as const;
export type ServiceRequestSource = typeof offlineRequestSources[number];
export const serviceStatusLabel = (status: string) => status === "Booked · awaiting confirmation" ? "Booked" : status;
export type ServiceRequestInput = Pick<GuestServiceRequest, "optionId" | "name" | "phone" | "email" | "quantity" | "arrival" | "departure" | "note"> & { roomTypeId?: string; status?: string; source?: ServiceRequestSource; proof?: BudgetAttachment; guestCount?: number };
export const eventGuestServices = (event: Pick<PlannerEvent, "guestServices">): GuestServices => ({ options: event.guestServices?.options || [], requests: event.guestServices?.requests || [] });
export const guestServicePath = (eventId: string, kind: GuestServiceKind) => `/guest-services/${encodeURIComponent(eventId)}/${kind}`;
export const publicServiceOptionOpen = (option: GuestServiceOption, today = new Date().toISOString().slice(0, 10)) =>
  option.published && option.active && (!option.cutoff || option.cutoff >= today);
export function isGuestServiceKind(value: string): value is GuestServiceKind { return serviceKinds.includes(value as GuestServiceKind); }
export function serviceBookingUrl(value: string) {
  try { const url = new URL(value.trim()); return url.protocol === "https:" && !url.username && !url.password ? url.toString() : null; } catch { return null; }
}
export function serviceOptionImage(image?: string) {
  if (image && ["/images/guest-services/hotel-bedroom.jpg", "/images/guest-services/hotel-suite.jpg", "/images/guest-services/forest-aso-oke.svg", "/images/guest-services/champagne-lace.svg"].includes(image)) return image;
  return image && image.length <= 650_000 && /^data:image\/(?:jpeg|png|webp);base64,[A-Za-z0-9+/]+={0,2}$/.test(image) ? image : undefined;
}
const isDate = (value: string) => {
  const instant = new Date(value + "T12:00:00Z");
  return /^\d{4}-\d{2}-\d{2}$/.test(value) && Number.isFinite(instant.getTime()) && instant.toISOString().slice(0, 10) === value;
};
export function stayNights(arrival: string, departure: string) {
  return (Date.parse(departure) - Date.parse(arrival)) / 86_400_000;
}
function assertOpen(event: PlannerEvent) { if (event.cancelledAt || event.stage === "prospect") throw Error("Guest services are available on active events."); }
function validWhole(value: number) { return Number.isSafeInteger(value) && value >= 0; }
function roomHeld(request: GuestServiceRequest) { return request.kind === "accommodation" && ["Booked · awaiting confirmation", "Confirmed"].includes(request.status); }
export function serviceRemaining(data: GuestServices, option: GuestServiceOption, roomTypeId?: string, excludeRequestId?: string) {
  const total = option.kind === "accommodation" ? option.rooms.find(room => room.id === roomTypeId)?.total : option.quantity;
  if (total === undefined || option.mode === "external") return undefined;
  const used = data.requests.filter(request => request.id !== excludeRequestId && request.optionId === option.id && request.status !== "Cancelled" && (option.kind !== "accommodation" || request.roomTypeId === roomTypeId && roomHeld(request))).reduce((sum, request) => sum + request.quantity, 0);
  return Math.max(0, total - used);
}
export function saveServiceOption(event: PlannerEvent, option: GuestServiceOption, actor: ServiceActor): PlannerEvent {
  assertOpen(event);
  if (!isGuestServiceKind(option.kind) || !option.title.trim() || option.title.trim().length > 120) throw Error("Give the option a name of up to 120 characters.");
  assertAreaEdit(event, actor, option.kind);
  if (!["managed", "external"].includes(option.mode) || !["NGN", "USD", "GBP", "EUR"].includes(option.currency)) throw Error("Choose a valid option type and currency.");
  if (!Number.isFinite(option.price) || option.price < 0 || option.quantity !== undefined && !validWhole(option.quantity)) throw Error("Use positive amounts and whole quantities.");
  if (option.image && (option.kind === "visa-travel" || !serviceOptionImage(option.image))) throw Error("Choose a valid JPG, PNG or WebP image using the upload field.");
  if (option.kind === "accommodation") {
    if (option.stayStart && !isDate(option.stayStart) || option.stayEnd && !isDate(option.stayEnd) ||
      option.stayStart && option.stayEnd && option.stayEnd <= option.stayStart) throw Error("Choose a valid hotel stay window.");
    if ([option.minNights, option.maxNights].some(value => value !== undefined && (!validWhole(value) || value < 1)) ||
      option.minNights && option.maxNights && option.maxNights < option.minNights) throw Error("Check the minimum and maximum stay.");
  }
  if (option.cutoff && !isDate(option.cutoff)) throw Error("Enter a valid cutoff date.");
  if (option.mode === "external" && !serviceBookingUrl(option.url)) throw Error("Add a secure https booking or ordering link.");
  if (option.kind === "aso-ebi" && option.mode === "managed" && option.quantity === undefined) throw Error("Enter the quantity available.");
  if (option.kind === "accommodation" && option.mode === "managed" && !option.rooms.length) throw Error("Add at least one room type and its rate.");
  if (new Set(option.rooms.map(room => room.id)).size !== option.rooms.length || option.rooms.some(room => !room.name.trim() || !Number.isFinite(room.rate) || room.rate < 0 || room.total !== undefined && !validWhole(room.total))) throw Error("Add a name, rate and a valid optional allocation for each room type.");
  const data = eventGuestServices(event), previous = data.options.find(item => item.id === option.id);
  if (previous?.pausedByAccess && option.active && actor !== "planner" && actor !== "client") throw Error("Ask the client or planner to reopen this option.");
  if (previous && previous.kind !== option.kind) throw Error("An option cannot move to another service.");
  const related = data.requests.filter(request => request.optionId === option.id && request.status !== "Cancelled");
  if (previous && related.length && previous.mode !== option.mode) throw Error("This option has requests. Turn it off and create a new option to change how guests book.");
  if (option.kind === "aso-ebi" && option.quantity !== undefined && related.reduce((sum, r) => sum + r.quantity, 0) > option.quantity) throw Error("The quantity cannot be lower than the existing reservations.");
  for (const request of related.filter(request=>request.kind === "accommodation" && option.mode === "managed")) {
    const room = option.rooms.find(room => room.id === request.roomTypeId);
    if (!room) throw Error("Keep room types with existing bookings, or cancel those bookings first.");
    if (room.total !== undefined && related.filter(r => r.roomTypeId === room.id && roomHeld(r)).reduce((sum,r) => sum+r.quantity,0) > room.total) throw Error("The allocation cannot be lower than rooms already held.");
  }
  const next = { ...option, title: option.title.trim(), url: option.mode === "external" ? serviceBookingUrl(option.url)! : "", addedBy: previous?.addedBy ?? previous?.updatedBy ?? actor, pausedByAccess: !option.active && previous?.pausedByAccess, updatedAt: new Date().toISOString(), updatedBy: actor };
  return { ...event, guestServices: { ...data, options: previous ? data.options.map(item => item.id === option.id ? next : item) : [...data.options, next] } };
}
export function submitServiceRequest(event: PlannerEvent, kind: GuestServiceKind, input: ServiceRequestInput, id = crypto.randomUUID(), at = new Date().toISOString(), actor: ServiceActor | "guest" = "guest"): PlannerEvent {
  assertOpen(event);
  const data = eventGuestServices(event), option = data.options.find(option => option.id === input.optionId && option.kind === kind);
  if (actor !== "guest") assertAreaEdit(event, actor, kind);
  if (!option || actor === "guest" && !publicServiceOptionOpen(option, at.slice(0, 10))) throw Error("This option is no longer accepting requests.");
  if (!input.name.trim() || input.name.trim().length>120 || !input.email.trim() && !input.phone.trim()) throw Error("Add your name and an email address or phone number.");
  if (input.email && !/^\S+@\S+\.\S+$/.test(input.email.trim())) throw Error("Enter a valid email address.");
  if (input.phone && !/^\+?[\d ().-]{5,}$/.test(input.phone.trim())) throw Error("Enter a valid contact phone number.");
  if (!Number.isSafeInteger(input.quantity) || input.quantity < 1 || input.quantity > 999) throw Error("Choose a whole quantity from 1 to 999.");
  if (input.arrival && !isDate(input.arrival) || input.departure && !isDate(input.departure) || input.departure && input.arrival && input.departure < input.arrival) throw Error("Check the arrival and departure dates.");
  if (kind === "accommodation" && option.mode === "managed" && (!input.arrival || !input.departure || input.departure <= input.arrival)) throw Error("Choose a check-in date and a later check-out date.");
  if (input.note.length > 1000) throw Error("Keep the note within 1,000 characters. Do not include identity document details.");
  const status = actor === "guest" ? serviceStatuses[kind][0] : input.status ?? serviceStatuses[kind][0];
  if (!serviceStatuses[kind].includes(status)) throw Error("Choose a valid starting status.");
  if (actor !== "guest" && input.source && !offlineRequestSources.includes(input.source)) throw Error("Choose how the request came in.");
  if (input.guestCount !== undefined && (kind !== "accommodation" || !validWhole(input.guestCount) || input.guestCount < 1 || input.guestCount > 999)) throw Error("Use a whole guest count from 1 to 999.");
  if (kind === "accommodation" && input.arrival && input.departure) {
    const nights = stayNights(input.arrival, input.departure);
    if ((option.stayStart && input.arrival < option.stayStart) || (option.stayEnd && input.departure > option.stayEnd)) throw Error("Choose dates within the hotel’s stay window.");
    if ((option.minNights && nights < option.minNights) || (option.maxNights && nights > option.maxNights)) throw Error("Choose a stay within the hotel’s night limits.");
  }
  if (actor !== "guest" && input.proof && (!/\.(pdf|png|jpe?g|webp)$/i.test(input.proof.name) ||
    !["application/pdf", "image/png", "image/jpeg", "image/webp"].includes(input.proof.type) || !validWhole(input.proof.size) || input.proof.size < 1 || input.proof.size > 15 * 1024 * 1024)) throw Error("Use a PDF, JPG, PNG or WebP receipt.");
  const room = option.rooms.find(room => room.id === input.roomTypeId);
  if (kind === "accommodation" && option.mode === "managed" && !room) throw Error("Choose a room type.");
  if (data.requests.some(request => request.id === id)) return event;
  const remaining = serviceRemaining(data, option, input.roomTypeId);
  const requiresStock = status !== "Cancelled" && (kind !== "accommodation" || actor === "guest" || status !== "Requested");
  if (requiresStock && remaining !== undefined && input.quantity > remaining) throw Error(`Only ${remaining} ${kind === "accommodation" ? "rooms" : "items"} remain for this option.`);
  const request: GuestServiceRequest = { optionId: input.optionId, roomTypeId: input.roomTypeId, quantity: input.quantity, arrival: input.arrival, departure: input.departure, id, kind, name: input.name.trim(), phone: input.phone.trim(), email: input.email.trim(), note: input.note.trim(), optionTitle: option.title, roomTypeName: room?.name, unitPrice: room?.rate ?? option.price, currency: option.currency, payments: [], status, addedBy: actor, source: actor === "guest" ? undefined : input.source, guestCount: input.guestCount, proof: actor === "guest" || !input.proof ? undefined : { id: input.proof.id, name: input.proof.name, type: input.proof.type, size: input.proof.size }, receivedAt: at, updatedAt: at, updatedBy: actor };
  return { ...event, guestServices: { ...data, requests: [request, ...data.requests] } };
}
export function changeServiceRequest(event: PlannerEvent, id: string, status: string, actor: ServiceActor): PlannerEvent {
  assertOpen(event);
  const data = eventGuestServices(event), request = data.requests.find(request => request.id === id);
  if (!request || !serviceStatuses[request.kind].includes(status)) throw Error("Choose a valid request and status.");
  assertAreaEdit(event, actor, request.kind);
  if (request.status === "Cancelled" && status !== "Cancelled") throw Error("Cancelled requests stay in the history. Add a new request to book again.");
  if (request.kind === "accommodation" && ["Booked · awaiting confirmation", "Confirmed"].includes(status)) {
    const option = data.options.find(option => option.id === request.optionId);
    if (!option) throw Error("The hotel option is unavailable.");
    const remaining = serviceRemaining(data, option, request.roomTypeId, request.id);
    if (remaining !== undefined && request.quantity > remaining) throw Error("There are not enough allocated rooms to hold this request.");
  }
  return { ...event, guestServices: { ...data, requests: data.requests.map(item => item.id === id ? { ...item, status, updatedBy: actor, updatedAt: new Date().toISOString() } : item) } };
}
export const servicePaid = (request: GuestServiceRequest) => request.payments.reduce((sum, payment) => sum + payment.amount, 0);
export function recordServicePayment(event: PlannerEvent, requestId: string, payment: GuestServicePayment, actor: ServiceActor): PlannerEvent {
  assertOpen(event);
  const data = eventGuestServices(event), request = data.requests.find(item => item.id === requestId);
  if (!request || request.status === "Cancelled") throw Error("Choose an active request.");
  assertAreaEdit(event, actor, request.kind);
  if (!Number.isFinite(payment.amount) || payment.amount <= 0 || (!isDate(payment.receivedOn) || payment.receivedOn > new Date().toISOString().slice(0,10))) throw Error("Add a positive amount and a valid payment date.");
  if (request.payments.some(item => item.id === payment.id)) return event;
  if (servicePaid(request) + payment.amount > request.quantity * request.unitPrice + .001) throw Error("The received amount exceeds this request’s balance.");
  return { ...event, guestServices: { ...data, requests: data.requests.map(item => item.id === requestId ? { ...item, payments: [...item.payments, payment], updatedBy: actor, updatedAt: new Date().toISOString() } : item) } };
}
export function serviceSummary(events: readonly PlannerEvent[], kind: GuestServiceKind, today = new Date().toISOString().slice(0,10)) {
  const data = events.map(eventGuestServices), requests = data.flatMap(data => data.requests).filter(request => request.kind === kind), options = data.flatMap(data => data.options).filter(option => option.kind === kind);
  const statuses = Object.fromEntries(serviceStatuses[kind].map(status => [status, requests.filter(request => request.status === status).length]));
  const collected: Record<string, number> = {};
  requests.forEach(request => { const paid = servicePaid(request); if (paid) collected[request.currency] = (collected[request.currency] || 0) + paid; });
  const available = options.filter(option => option.active && (!option.cutoff || option.cutoff >= today));
  const cutoff = available.map(option => option.cutoff).filter(Boolean).sort()[0] || "";
  const rooms = options.filter(option => option.mode === "managed").flatMap(option => option.rooms);
  const allocated = rooms.length > 0 && rooms.every(room => room.total !== undefined) ? rooms.reduce((sum, room) => sum + (room.total ?? 0), 0) : undefined;
  return { requests, options, statuses, collected, cutoff, allocated, total: requests.length, awaiting: requests.filter(request => kind === "aso-ebi" ? request.status === "Paid · awaiting confirmation" : kind === "accommodation" ? request.status === "Booked · awaiting confirmation" : ["Submitted", "Payment confirmed"].includes(request.status)).length, held: requests.filter(roomHeld).reduce((sum,r)=>sum+r.quantity,0), requested: requests.filter(r=>r.status !== "Cancelled").reduce((sum,r)=>sum+r.quantity,0) };
}
