import type { GuestServiceKind, GuestServiceOption, GuestServiceRequest } from "./guest-services";
import type { PlannerEvent } from "./planner-events";
export type PlannerClientServiceKind = GuestServiceKind | "website";
export type PlannerServicePreviewOption = GuestServiceOption & { previewImage: string; imageAlt: string };
/** Review fixtures only. Never seed event records, public guest pages or Client Hub with these. */
export function plannerClientServicePreview(event: PlannerEvent, kind: GuestServiceKind) {
  const date = /^\d{4}-\d{2}-\d{2}$/.test(event.date || "") ? event.date : "2027-02-28";
  const base = { kind, description: "", mode: "managed" as const, url: "", price: 0, currency: "NGN", rooms: [], location: "Lagos, Nigeria", phone: "", cutoff: date, service: "", published: true, active: true, updatedAt: "2026-11-19T09:00:00Z", updatedBy: "client" as const };
  const options: PlannerServicePreviewOption[] = kind === "aso-ebi" ? [
    { ...base, id: "sample-lace", title: "Champagne lace", description: "Six yards of lace in a soft champagne tone. Collection is arranged by the host.", price: 45000, quantity: 50, previewImage: "/images/guest-services/champagne-lace.svg", imageAlt: "Illustrative champagne lace fabric swatch" },
    { ...base, id: "sample-aso-oke", title: "Forest green aso oke", description: "A woven green and gold set for the celebration. Guest preferences are collected by the host.", price: 65000, quantity: 30, previewImage: "/images/guest-services/forest-aso-oke.svg", imageAlt: "Illustrative green and gold woven fabric swatch" },
  ] : kind === "accommodation" ? [
    { ...base, id: "sample-hotel", title: "Celebration room block", description: "A host-held allocation close to the venue. Requests are confirmed by the client.", rooms: [{ id: "double", name: "Double", rate: 95000, total: 12 }, { id: "single", name: "Single", rate: 75000, total: 8 }], previewImage: "/images/guest-services/hotel-suite.jpg", imageAlt: "Stock photo of a luxury hotel suite with a king-size bed" },
    { ...base, id: "sample-direct-hotel", title: "Stay near the venue", description: "Guests arrange their stay directly with the hotel. The host shares the booking details.", mode: "external", rooms: [], previewImage: "/images/guest-services/hotel-bedroom.jpg", imageAlt: "Stock photo of a bright hotel room with white bedding", service: "Book directly with hotel" },
  ] : [
    { ...base, id: "sample-arrival", title: "Airport welcome & transfer", description: "An arrival pickup with a meeting point and an onward journey to the hotel. The host confirms times with guests.", price: 35000, service: "Airport transfer", previewImage: "/images/guest-services/airport-arrival.jpg", imageAlt: "Stock photo of an aircraft taking off into a blue sky" },
    { ...base, id: "sample-entry", title: "Entry information & visa help", description: "Guests can ask for help understanding entry requirements and planning their arrival. Guidance is arranged by the host.", price: 0, service: "Visa help", previewImage: "/images/guest-services/airport-terminal.jpg", imageAlt: "Stock photo of an aircraft at the gate seen through an airport terminal" },
  ];
  const people = ["Ada Okeke", "Tunde Bello", "Amaka Obi"];
  const requests: GuestServiceRequest[] = people.map((name, index) => {
    const option = options[index === 2 ? 1 : 0];
    const quantity = index === 0 ? 2 : 1;
    const status = kind === "aso-ebi" ? ["Paid · awaiting confirmation", "Confirmed", "Collected"][index] : kind === "accommodation" ? ["Booked · awaiting confirmation", "Confirmed", "Requested"][index] : ["Submitted", "In progress", "Completed"][index];
    const unitPrice = kind === "accommodation" ? option.rooms[0]?.rate || 0 : option.price;
    return { id: `sample-request-${index}`, kind, optionId: option.id, optionTitle: option.title, name, phone: "", email: "", quantity, arrival: date, departure: "", note: kind === "visa-travel" ? "Arrival details to be confirmed with the host." : "Arrangements are managed by the client.", status, unitPrice, currency: option.currency, roomTypeId: kind === "accommodation" && index !== 2 ? "double" : undefined, roomTypeName: kind === "accommodation" && index !== 2 ? "Double" : undefined, payments: kind === "aso-ebi" || kind === "visa-travel" && index === 1 ? [{ id: `sample-payment-${index}`, amount: unitPrice * quantity, receivedOn: "2026-11-18", reference: "Sample payment" }] : [], receivedAt: "2026-11-18T10:00:00Z", updatedAt: "2026-11-19T09:00:00Z", updatedBy: "client" };
  });
  return { options, requests };
}
