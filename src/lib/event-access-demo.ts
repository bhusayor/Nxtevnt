import { endPartnerAccess, eventAccess, type EventActor, type EventPartner } from "./event-access";
import { sampleGuestWorkspace } from "./event-guests";
import { eventGuestServices, submitServiceRequest, type GuestServiceOption } from "./guest-services";
import type { PlannerEvent } from "./planner-events";

export const eventAccessDemoId = "business-demo:event-traditional";

const at = (day: string) => `${day}T10:00:00.000Z`;
const dayFrom = (day: string, offset: number) => {
  const date = new Date(at(day));
  date.setUTCDate(date.getUTCDate() + offset);
  return date.toISOString().slice(0, 10);
};

export function withReviewAsoEbi(event: PlannerEvent, today: string): PlannerEvent {
  if (event.id !== eventAccessDemoId || event.tier !== "premium" || event.cancelledAt || event.stage === "prospect") return event;
  const services = eventGuestServices(event);
  if (!services.options.some(option => option.id === "travel-eko") || services.options.some(option => option.kind === "aso-ebi") || services.requests.some(request => request.kind === "aso-ebi")) return event;

  const receivedOn = dayFrom(today, -4);
  const cutoff = event.date > dayFrom(today, 14) ? dayFrom(event.date, -7) : dayFrom(today, 7);
  const fabrics: GuestServiceOption[] = [
    { id: "review-aso-oke", title: "Forest green aso oke", description: "Handwoven green fabric with gold detailing. Collect it at the final fitting.", image: "/images/guest-services/forest-aso-oke.svg", price: 65_000, quantity: 60 },
    { id: "review-lace", title: "Champagne lace", description: "Soft champagne lace for the reception. Each order includes five yards.", image: "/images/guest-services/champagne-lace.svg", price: 55_000, quantity: 40 },
  ].map(fabric => ({
    ...fabric, kind: "aso-ebi", mode: "managed", url: "", currency: "NGN", rooms: [], location: "Victoria Island, Lagos",
    phone: "", cutoff, service: "", published: true, active: true, addedBy: "client", updatedBy: "client", updatedAt: at(receivedOn),
  }));
  const request = { arrival: "", departure: "", note: "", phone: "", quantity: 1 };
  let next: PlannerEvent = { ...event, guestServices: { ...services, options: [...services.options, ...fabrics] } };
  next = submitServiceRequest(next, "aso-ebi", { ...request, optionId: fabrics[0].id, name: "Funmi Bello", email: "funmi@example.com" }, "review-aso-web", at(receivedOn));
  next = submitServiceRequest(next, "aso-ebi", { ...request, optionId: fabrics[1].id, name: "Kemi Adebayo", email: "kemi@example.com", status: "Confirmed", source: "WhatsApp", quantity: 2 }, "review-aso-confirmed", at(receivedOn), "client");
  const data = eventGuestServices(next);
  return {
    ...next,
    guestServices: { ...data, requests: data.requests.map(order => order.id === "review-aso-confirmed" ? {
      ...order, payments: [{ id: "review-aso-payment", amount: order.unitPrice * order.quantity, receivedOn, reference: "Bank transfer" }],
    } : order) },
  };
}

export function populateEventAccessDemo(event: PlannerEvent, today: string): PlannerEvent {
  if (event.id !== eventAccessDemoId || event.cancelledAt || event.stage === "prospect") return event;
  // Existing arrangements win if the review event has already been used.
  if (event.peopleAccess || event.guestServices?.options.length || event.guestServices?.requests.length) return event;

  const stayDate = event.date > dayFrom(today, 10) ? event.date : dayFrom(today, 28);
  const invitedAt = at(dayFrom(today, -8));
  const travelAccess = { accommodation: "full", "visa-travel": "full" } as const;
  const plannerName = "Amaka Okafor";
  const makePartner = (profile: Pick<EventPartner, "id" | "accountId" | "name" | "business" | "status" | "access">): EventPartner => ({
    ...profile, token: crypto.randomUUID(), role: "partner", from: "planner", invitedBy: plannerName, invitedAt,
  });
  const waiting = makePartner({ id: "travel-tammy", accountId: "tammy-travel", name: "Tammy Bello", business: "Tammy Travel Concierge", status: "waiting", access: travelAccess });
  const joined = makePartner({ id: "travel-dara", accountId: "dara-occasions", name: "Dara Williams", business: "Dara Occasions", status: "active", access: { ...travelAccess, guests: "view" } });
  const departing = makePartner({ id: "travel-chioma", accountId: "chioma-studio", name: "Chioma Okafor", business: "The Guest Studio", status: "active", access: { accommodation: "full" } });
  const joinedActor: EventActor = `partner:${joined.id}`;
  const departingActor: EventActor = `partner:${departing.id}`;
  const previousGuestAccess = event.guestWorkspace?.clientAccessLevel ?? 2;
  const guests = event.guestWorkspace ?? { ...sampleGuestWorkspace(), clientAccessLevel: previousGuestAccess };
  const base: Omit<GuestServiceOption, "id" | "title" | "kind" | "description"> = {
    mode: "managed", url: "", price: 0, currency: "NGN", rooms: [], location: "Victoria Island, Lagos", phone: "",
    cutoff: dayFrom(stayDate, -7), service: "", published: true, active: true, updatedAt: invitedAt, addedBy: "planner", updatedBy: "planner",
  };
  const hotelOptions: GuestServiceOption[] = [
    {
      ...base, id: "travel-eko", kind: "accommodation", title: "Wedding guest room block", hotelName: "Eko Signature", image: "/images/guest-services/hotel-bedroom.jpg",
      description: "Breakfast included. Ask the hotel about early check-in when confirming your stay.",
      rooms: [{ id: "deluxe", name: "Deluxe king", rate: 180_000, total: 15 }, { id: "suite", name: "Executive suite", rate: 245_000, total: 5 }],
      stayStart: dayFrom(stayDate, -2), stayEnd: dayFrom(stayDate, 3), minNights: 1, maxNights: 4,
    },
    {
      ...base, id: "travel-continental", kind: "accommodation", title: "Reception weekend rate", hotelName: "Lagos Continental", image: "/images/guest-services/hotel-suite.jpg",
      description: "A Victoria Island stay for guests arriving early or staying after the reception.",
      rooms: [{ id: "superior", name: "Superior room", rate: 120_000, total: 12 }, { id: "twin", name: "Twin room", rate: 145_000, total: 8 }],
      stayStart: dayFrom(stayDate, -2), stayEnd: dayFrom(stayDate, 3), minNights: 1, maxNights: 4, addedBy: joinedActor, updatedBy: joinedActor,
    },
    {
      ...base, id: "travel-george", kind: "accommodation", title: "Garden wing guest rate", hotelName: "The George", image: "/images/guest-services/hotel-suite.jpg",
      description: "A quieter stay in Ikoyi, with breakfast included.", location: "Ikoyi, Lagos",
      rooms: [{ id: "garden", name: "Garden king", rate: 160_000, total: 8 }],
      stayStart: dayFrom(stayDate, -2), stayEnd: dayFrom(stayDate, 3), minNights: 2, maxNights: 4, addedBy: departingActor, updatedBy: departingActor,
    },
  ];
  const transfer: GuestServiceOption = {
    ...base, id: "travel-transfer", kind: "visa-travel", title: "Airport pickup to Victoria Island", description: "Share your arrival time and the host will confirm the pickup details.",
    service: "Airport transfer", price: 45_000, location: "Murtala Muhammed International Airport", addedBy: joinedActor, updatedBy: joinedActor,
  };
  let next: PlannerEvent = {
    ...event, guestWorkspace: guests,
    guestServices: { options: [...hotelOptions, transfer], requests: [] },
    peopleAccess: {
      planner: { guests: previousGuestAccess === 3 ? "full" : "view", accommodation: "full", "visa-travel": "full", "control-room": "view" },
      staff: {
        "business-demo:staff-ada": { overview: "view", guests: "view", accommodation: "view", tasks: "full" },
        "business-demo:staff-tunde": { overview: "view", tasks: "full", agenda: "full" },
      },
      partners: [waiting, joined, departing],
      requests: [{ area: "website", actor: "planner", name: plannerName, status: "pending", at: at(dayFrom(today, -1)) }],
    },
  };

  const receivedAt = at(dayFrom(today, -4));
  const webStay = { arrival: dayFrom(stayDate, -1), departure: dayFrom(stayDate, 1), note: "", phone: "", quantity: 1 };
  next = submitServiceRequest(next, "accommodation", { ...webStay, optionId: "travel-eko", roomTypeId: "suite", name: "Funmi Bello", email: "funmi@example.com" }, "room-web", receivedAt);
  next = submitServiceRequest(next, "accommodation", { ...webStay, optionId: "travel-eko", roomTypeId: "deluxe", name: "Ngozi Okafor", email: "ngozi@example.com", quantity: 2, status: "Confirmed", source: "Phone" }, "room-confirmed", receivedAt, "planner");
  next = submitServiceRequest(next, "accommodation", { ...webStay, optionId: "travel-continental", roomTypeId: "superior", name: "Bola Adeyemi", email: "bola@example.com", status: "Booked · awaiting confirmation", source: "WhatsApp" }, "room-booked", receivedAt, joinedActor);
  next = submitServiceRequest(next, "accommodation", { ...webStay, optionId: "travel-george", roomTypeId: "garden", name: "Ifeoma Bassey", email: "ifeoma@example.com", status: "Confirmed", source: "Email" }, "room-archive-confirmed", receivedAt, departingActor);
  next = submitServiceRequest(next, "accommodation", { ...webStay, optionId: "travel-george", roomTypeId: "garden", name: "Emeka Nwosu", email: "emeka@example.com", status: "Requested", source: "Phone" }, "room-archive-requested", receivedAt, departingActor);
  next = submitServiceRequest(next, "visa-travel", { ...webStay, optionId: transfer.id, departure: "", name: "Kemi Adebayo", email: "kemi@example.com" }, "transfer-web", receivedAt);

  const ended = endPartnerAccess(next, departing.id, "client");
  const access = eventAccess(ended);
  return withReviewAsoEbi({
    ...ended,
    visibleTabs: [...new Set([...(ended.visibleTabs ?? ["guests", "agenda"] as const), "guests", "accommodation", "visa-travel", "website", "control-room"] as const)],
    peopleAccess: { ...access, partners: access.partners.map(person => person.id === departing.id ? { ...person, endedAt: at(dayFrom(today, -2)) } : person) },
  }, today);
}
