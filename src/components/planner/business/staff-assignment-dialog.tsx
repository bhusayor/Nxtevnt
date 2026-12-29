"use client";

import { useState } from "react";
import { CalendarDays, LockSimple } from "@/components/ui/icons";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";
import { usePlannerEvents } from "@/lib/planner-events";
import type { PlannerTeamMember } from "@/lib/planner-team";
import { saveStaffEventAssignments, useBusinessWorkspace } from "@/lib/planner-business-workspace";
import { roleForStaff, useTeamRoles } from "@/lib/planner-roles";
import { ServiceDialog } from "../guest-services/service-ui";
import { StaffEventPicker } from "./staff-event-picker";

export function StaffAssignmentDialog({ member, onClose, onSaved }: {
  member: PlannerTeamMember; onClose: () => void; onSaved: (name: string) => void;
}) {
  const workspace = useBusinessWorkspace(), roles = useTeamRoles(), events = usePlannerEvents();
  const detail = workspace.staff[member.id], role = roleForStaff(roles, detail);
  const locked = member.isOwner || role?.id === "super-admin";
  const [scope, setScope] = useState<"all" | "assigned">(role?.scope || detail?.eventScope || "assigned");
  const [selected, setSelected] = useState(detail?.assignedEventIds || []), [error, setError] = useState("");
  return <ServiceDialog wide title="Assign events" description={member.name} onClose={onClose} footer={<div className="flex justify-end gap-2"><Button variant="outline" onClick={onClose}>{locked ? "Close" : "Cancel"}</Button>{!locked && <Button type="submit" form="staff-event-assignments">Save assignments</Button>}</div>}>
    <form id="staff-event-assignments" className="space-y-5" onSubmit={event => {
      event.preventDefault();
      try { saveStaffEventAssignments(member.id, scope, selected); onSaved(member.name); onClose(); }
      catch (problem) { setError(problem instanceof Error ? problem.message : "Could not save event assignments."); }
    }}>
      <div className="flex items-start gap-3 rounded-xl bg-[#f7f7f7] p-4"><CalendarDays className="mt-0.5 size-5 shrink-0 text-brand-primary" /><div><p className="text-sm font-semibold">{role?.name || detail?.role || "Staff"}</p><p className="mt-1 text-sm leading-5 text-text-secondary">Their role controls what they can do. Assignments control which events they can see.</p></div></div>
      {locked ? <p className="flex gap-2 text-sm leading-6 text-text-secondary"><LockSimple className="mt-1 size-4 shrink-0" />Super admin has full access to all events. This access cannot be restricted.</p> : <>
        <Select label="Events they can see" value={scope} onValueChange={value => setScope(value as "all" | "assigned")} options={[{ value: "assigned", label: "Assigned events only" }, { value: "all", label: "All events" }]} />
        {scope === "assigned" ? <StaffEventPicker events={events} member={member} selected={selected} onChange={setSelected} /> : <p className="rounded-xl bg-[#eaf3ed] p-4 text-sm leading-6 text-brand-primary">Includes every event in your business, including events you create later.</p>}
      </>}
      {error && <p role="alert" className="text-sm text-error">{error}</p>}
    </form>
  </ServiceDialog>;
}
