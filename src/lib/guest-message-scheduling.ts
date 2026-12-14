import { guestAccessCapabilities, guestGatePin, type GuestMessageRun, type GuestScheduledMessage, type GuestWorkspaceData } from "./event-guests";
import { guestMessageCreditCost } from "./guest-message-credits";
import { guestMessageDelivery, type InvitationEvent } from "./guest-invitations";

export function zonedGuestDateTime(iso: string, timeZone: string) {
  const parts = new Intl.DateTimeFormat("sv-SE", { timeZone, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(new Date(iso));
  const value = (key: string) => parts.find(part => part.type === key)?.value || "";
  return `${value("year")}-${value("month")}-${value("day")}T${value("hour")}:${value("minute")}`;
}
export function guestScheduledInstant(local: string, timeZone: string, now = Date.now()) {
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(local)) throw Error("Choose a date and time for this message.");
  const desired = Date.parse(local + ":00Z");
  let candidate = desired;
  try { for (let attempt = 0; attempt < 3; attempt++) candidate += desired - Date.parse(zonedGuestDateTime(new Date(candidate).toISOString(), timeZone) + ":00Z"); }
  catch { throw Error("Choose a valid event time zone."); }
  if (!Number.isFinite(candidate) || zonedGuestDateTime(new Date(candidate).toISOString(), timeZone) !== local) throw Error("This time does not exist in the selected time zone. Choose another time.");
  if (candidate <= now) throw Error("Choose a time in the future.");
  return new Date(candidate).toISOString();
}
export function saveGuestSchedule(data: GuestWorkspaceData, schedule: GuestScheduledMessage, now = Date.now()) {
  if (!guestAccessCapabilities(data.clientAccessLevel || 3).sendMessages) throw Error("Client access is required to schedule messages.");
  if (!Number.isFinite(Date.parse(schedule.scheduledFor)) || Date.parse(schedule.scheduledFor) <= now) throw Error("Choose a time in the future.");
  if (!schedule.subject.trim() || !schedule.body.trim() || !schedule.channels.length || schedule.channels.some(channel => !["Email", "WhatsApp", "SMS"].includes(channel))) throw Error("Add a message and choose at least one channel.");
  if (schedule.channels.includes("Email") && !/^\S+@\S+\.\S+$/.test(schedule.replyTo)) throw Error("Add a valid reply-to email.");
  const recipients = [...new Set(schedule.recipientIds)].filter(id => data.guests.some(guest => guest.id === id && schedule.channels.some(channel => channel === "Email" ? guest.email : guest.phone)));
  if (!recipients.length) throw Error("No guests have contact details for these channels.");
  const previous = data.scheduledMessages?.find(item => item.id === schedule.id);
  if (previous && previous.status !== "scheduled" && previous.status !== "failed") throw Error("This message is no longer waiting to send.");
  return { ...data, scheduledMessages: [...(data.scheduledMessages || []).filter(item => item.id !== schedule.id), { ...schedule, recipientIds: recipients, channels: [...new Set(schedule.channels)], status: "scheduled" as const }] };
}
/** Browser-local prototype dispatch. It never claims provider delivery or runs while the browser is closed. */
export function processGuestSchedules(data: GuestWorkspaceData, origin: string, eventId: string, now: string, charge: (credits: number) => boolean, event?: InvitationEvent): GuestWorkspaceData {
  if (!guestAccessCapabilities(data.clientAccessLevel || 3).sendMessages) return data;
  const due = (data.scheduledMessages || []).filter(schedule => schedule.status === "scheduled" && Date.parse(schedule.scheduledFor) <= Date.parse(now));
  if (!due.length) return data;
  const runs: GuestMessageRun[] = [], invitationIds = new Set<string>(), codeIds = new Set<string>();
  const scheduledMessages = (data.scheduledMessages || []).map(schedule => {
    if (!due.includes(schedule)) return schedule;
    if (data.messageRuns.some(run => run.scheduledId === schedule.id)) return { ...schedule, status: "processed" as const };
    const guests = data.guests.filter(guest => schedule.recipientIds.includes(guest.id));
    const payload = guestMessageDelivery(schedule, origin, eventId, schedule.channels, event);
    const { body } = payload;
    const recipients = guests.flatMap(guest => schedule.channels.filter(channel => channel === "Email" ? guest.email : guest.phone).map(channel => ({ id: guest.id, name: guest.name, channel, status: "pending" as const, rsvp: guest.rsvp === "coming", body: schedule.kind === "Gate codes" ? `${body}\n\nYour entrance PIN: ${guestGatePin(guest.id)}` : body })));
    if (!recipients.length) return { ...schedule, status: "failed" as const, error: "No eligible recipients remain. Review contact details and create a new schedule." };
    const credits = guestMessageCreditCost(recipients);
    if (credits > 0 && !charge(credits)) {
      return { ...schedule, status: "failed" as const, creditsNeeded: credits, error: "This message is still unsent. Edit the schedule to choose a new time." };
    }
    if (schedule.kind === "Invitation") recipients.forEach(recipient => invitationIds.add(recipient.id));
    if (schedule.kind === "Gate codes") recipients.forEach(recipient => codeIds.add(recipient.id));
    runs.push({ ...payload, id: `scheduled:${schedule.id}`, scheduledId: schedule.id, prototype: true, kind: schedule.kind, sentAt: now, subject: schedule.subject, recipients, credits, author: "Planner" });
    return { ...schedule, status: "processed" as const };
  });
  return { ...data, scheduledMessages, messageRuns: [...runs, ...data.messageRuns], guests: data.guests.map(guest => ({ ...guest, ...(invitationIds.has(guest.id) ? { invitedAt: now, invitationFailedAt: undefined } : {}), ...(codeIds.has(guest.id) ? { gateCodeSentAt: now } : {}) })) };
}
