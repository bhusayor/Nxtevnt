import { defaultGateSettings, guestGatePin, type EventGuest, type GuestWorkspaceData } from "./event-guests";

export function guestCheckInCounts(guests: readonly EventGuest[]) {
  const expected = guests.filter(guest => guest.rsvp === "coming" && !guest.walkIn);
  return {
    checkedIn: guests.filter(guest => guest.checkedInAt).length,
    notYetIn: expected.filter(guest => !guest.checkedInAt).length,
    expected: expected.length,
    walkIns: guests.filter(guest => guest.walkIn && guest.checkedInAt).length,
  };
}

export const guestGateCode = (eventId: string, guestId: string) => `NXTEVNT:GATE:${eventId}:${guestId}`;
export const guestGateTable = (data: GuestWorkspaceData, guest: EventGuest) => data.tables.find(table => table.id === guest.tableId)?.name ?? "Table unassigned";
export const guestGateBand = (data: GuestWorkspaceData, guest: EventGuest) =>
  (data.gateSettings ?? defaultGateSettings()).bandRules.find(rule => guest.tags.includes(rule.tag) && rule.band !== "None / N/A")?.band;
export const guestGateSide = (guest: EventGuest) => guest.tags.find(tag => /side|bride.s friends|groom.s friends/i.test(tag) && /bride|groom/i.test(tag));
export const guestArrivalGroup = (data: GuestWorkspaceData, guest: EventGuest) =>
  guest.groupId ? data.guests.filter(person => person.groupId === guest.groupId) : [guest];

export function searchGateGuests(guests: readonly EventGuest[], query: string) {
  const value = query.trim().toLocaleLowerCase();
  if (!value) return guests.filter(guest => guest.rsvp === "coming" || guest.checkedInAt || guest.walkIn);
  const digits = /^[+\d ().-]+$/.test(value) ? value.replace(/\D/g, "") : "";
  return guests.filter(guest => {
    const phone = guest.phone.replace(/\D/g, "");
    const local = phone.startsWith("234") ? `0${phone.slice(3)}` : phone;
    return guest.name.toLocaleLowerCase().includes(value) || guestGatePin(guest.id) === value ||
      Boolean(digits.length >= 3 && (phone.includes(digits) || local.includes(digits)));
  });
}

export function resolveGateCode(guests: readonly EventGuest[], eventId: string, value: string) {
  return guests.find(guest => guestGateCode(eventId, guest.id) === value.trim());
}

export function setGuestArrival(data: GuestWorkspaceData, ids: readonly string[], arriving: boolean, by?: string, at = new Date().toISOString()): GuestWorkspaceData {
  const selected = new Set(ids);
  if ([...selected].some(id => !data.guests.some(guest => guest.id === id))) throw Error("A selected guest is no longer on the list.");
  const guests = data.guests.map(guest => {
    if (!selected.has(guest.id) || Boolean(guest.checkedInAt) === arriving) return guest;
    return { ...guest, checkedInAt: arriving ? at : undefined, checkedInBy: arriving ? by || "Planner" : undefined };
  });
  return { ...data, guests };
}

export function addGuestWalkIn(data: GuestWorkspaceData, input: { name: string; phone: string }, by: string): GuestWorkspaceData {
  if (!(data.gateSettings ?? defaultGateSettings()).allowWalkIns) throw Error("This event is not accepting walk-ins.");
  const name = input.name.trim(), phone = input.phone.trim();
  if (!name || name.length > 100) throw Error("Enter the guest’s name, up to 100 characters.");
  if (phone && !/^\+?[\d ()-]{5,}$/.test(phone)) throw Error("Check the phone number.");
  const guest: EventGuest = {
    id: crypto.randomUUID(), name, phone, email: "", group: "", tags: [], rsvp: "coming",
    ageGroup: "adult", adults: 1, children: 0, dietary: "", walkIn: true,
    checkedInAt: new Date().toISOString(), checkedInBy: by,
  };
  return { ...data, guests: [...data.guests, guest] };
}
