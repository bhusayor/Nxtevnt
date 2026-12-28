"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { saveStaffCheckIn, useBusinessWorkspace, type StaffCheckIn } from "@/lib/planner-business-workspace";
import { checkInRatingLabel, checkInRatings, monthLabel } from "@/lib/team-performance";
import type { PlannerTeamMember } from "@/lib/planner-team";
import { ServiceDialog } from "../guest-services/service-ui";

export function TeamCheckInDialog({ member, initial, month, owner, leads, onClose, onSaved, hasNext }: { member: PlannerTeamMember; initial?: StaffCheckIn; month: string; owner: boolean; leads: PlannerTeamMember[]; onClose: () => void; onSaved: () => void; hasNext: boolean }) {
  const store=useBusinessWorkspace(), pending=(store.checkInDrafts||[]).find(draft=>draft.memberId===member.id&&draft.month===month), opening=initial||pending;
  const [rating, setRating] = useState<StaffCheckIn["rating"]|undefined>(initial ? checkInRatingLabel(initial.rating) : undefined), [note,setNote] = useState(opening?.note || ""), [sharedWith,setSharedWith] = useState(initial?.sharedWith || "private"), [error,setError] = useState(""), [helpingOn,setHelpingOn]=useState(opening?.helpingOn===undefined?"":String(opening.helpingOn));
  return <ServiceDialog title={`${member.name} · ${monthLabel(month)}`} description={owner ? "Your monthly record, in your own words. Private unless you choose to share it." : "The owner shared this check-in with you."} onClose={onClose} footer={<div className="flex justify-end gap-2"><Button variant="outline" onClick={onClose}>{owner ? "Cancel" : "Close"}</Button>{owner && <Button type="submit" form="team-check-in">{hasNext ? "Save and next" : "Save check-in"}</Button>}</div>}>
    {owner ? <form id="team-check-in" className="space-y-5" onSubmit={event => { event.preventDefault(); try { if(!rating)throw Error("Choose a rating before saving."); saveStaffCheckIn({ id: initial?.id || crypto.randomUUID(), memberId: member.id, month, rating, note, helpingOn:helpingOn===""?undefined:Number(helpingOn), sharedWith: sharedWith === "private" ? undefined : sharedWith, updatedAt: new Date().toISOString() }); onSaved(); } catch (problem) { setError(problem instanceof Error ? problem.message : "Could not save this check-in."); } }}><Select label="Rating" value={rating||"choose"} onValueChange={value => setRating(value as StaffCheckIn["rating"])} options={[{value:"choose",label:"Choose a rating",disabled:true},...checkInRatings.map(value => ({ value, label:value }))]} /><Textarea label="Your note" optional maxLength={3000} rows={5} value={note} onChange={event => setNote(event.target.value)} placeholder="What went well? Where could they use support?" /><Input label="Helping on" helperText="Number of events" optional type="number" min="0" step="1" value={helpingOn} onChange={event=>setHelpingOn(event.target.value)}/><Select label="Who can see this check-in?" value={sharedWith} onValueChange={setSharedWith} options={[{ value:"private", label:"Only me · Private" }, ...leads.map(lead => ({ value:lead.id, label:`Share with ${lead.name} · Lead planner` }))]} />{error && <p role="alert" className="text-sm text-error">{error}</p>}</form> : <div className="space-y-4"><p className="text-base font-semibold">{initial && checkInRatingLabel(initial.rating)}</p><p className="whitespace-pre-wrap text-sm leading-7 text-text-secondary">{initial?.note || "No note added."}</p></div>}
  </ServiceDialog>;
}
