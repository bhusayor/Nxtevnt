import { accessRequestFor, decideAreaAccess, getAreaAccess, type AccessRequest } from "./event-access";
import type { PlannerEvent } from "./planner-events";

const approvalDelay = 1_200;
const supportedAreas = ["aso-ebi", "accommodation", "visa-travel", "control-room"];

export function prototypeApprovalAt(event: PlannerEvent, request: AccessRequest | undefined) {
  if (event.tier !== "premium" || event.cancelledAt || event.stage === "prospect" || request?.actor !== "planner" ||
    request.status !== "pending" || !supportedAreas.includes(request.area) || getAreaAccess(event, request.actor, request.area) !== "view") return null;
  const start = Date.parse(request.at);
  return Number.isFinite(start) ? start + approvalDelay : null;
}

export function approvePrototypeAreaRequest(event: PlannerEvent, request: AccessRequest, now = Date.now()) {
  const current = accessRequestFor(event, request.actor, request.area);
  const due = prototypeApprovalAt(event, current);
  return current && current.at === request.at && due !== null && now >= due ? decideAreaAccess(event, current, true) : event;
}
