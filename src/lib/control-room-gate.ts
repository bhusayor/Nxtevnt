import { controlGatePost, controlStatusNames, eventControlRoom, recordControlStatus, requireControlCrew, type EventControlRoomData } from "./event-control-room";
import { guestAccessCapabilities, guestWorkspaceData, type GuestWorkspaceData } from "./event-guests";
import { addGuestWalkIn, setGuestArrival } from "./guest-checkin";
import { getAreaAccess } from "./event-access";
import type { PlannerEvent } from "./planner-events";

export type GateOperator = { planner: string } | { token: string; crewId: string; passcodeProof?: string };
export type GateAction = { kind: "check-in"; ids: string[] } | { kind: "walk-in"; name: string; phone: string } | { kind: "support" };
export type GateOperations = { data: GuestWorkspaceData; run: (action: GateAction) => boolean };

export function availableGateData(event: PlannerEvent) {
  if (event.cancelledAt || event.stage === "prospect" || event.tier !== "premium" || !controlGatePost(eventControlRoom(event))) return;
  const data = guestWorkspaceData(event.guestWorkspace);
  if (getAreaAccess(event, "planner", "guests") === "full" && guestAccessCapabilities(data.clientAccessLevel ?? 3).manageGuests) return data;
}

export function operateControlGate(event: PlannerEvent, operator: GateOperator, action: GateAction): PlannerEvent {
  const by = "planner" in operator ? operator.planner : requireControlCrew(event, operator.token, operator.crewId, operator.passcodeProof).name;
  const data = availableGateData(event);
  const post = controlGatePost(eventControlRoom(event));
  if (!data || !post) throw Error("Guest check-in is unavailable for this board.");
  if (action.kind === "support") return post.status === "help-now" ? event : recordControlStatus(event, post, "help-now", "Gate support requested", by);
  const guestWorkspace = action.kind === "check-in" ? setGuestArrival(data, action.ids, true, by) : addGuestWalkIn(data, action, by);
  return { ...event, guestWorkspace };
}

export function controlRoomActivity(room: EventControlRoomData, gate?: GuestWorkspaceData) {
  const posts = room.activity.map(item => ({
    id: item.id, at: item.at, tone: "status" in item && item.status === "help-now" && !item.action ? "urgent" : "status",
    text: "kind" in item ? `${item.by} joined the board`
      : item.action === "help-claimed" ? `${item.by} took ${item.areaTitle}`
      : item.action === "help-resolved" ? `${item.by} resolved ${item.areaTitle}`
      : `${item.by} marked ${item.areaTitle} ${controlStatusNames[item.status].toLowerCase()}`,
    note: "note" in item ? item.note : "",
  }));
  const arrivals = (gate?.guests ?? []).flatMap(guest => guest.checkedInAt ? [{
    id: `arrival:${guest.id}`, at: guest.checkedInAt, tone: "arrival",
    text: guest.walkIn ? `${guest.name} added as a walk-in` : `${guest.name} checked in`,
    note: guest.checkedInBy ? `By ${guest.checkedInBy}` : "",
  }] : []);
  return [...posts, ...arrivals]
    .filter(entry => !room.startedAt || entry.at >= room.startedAt)
    .sort((a, b) => Date.parse(b.at) - Date.parse(a.at)).slice(0, 12);
}
