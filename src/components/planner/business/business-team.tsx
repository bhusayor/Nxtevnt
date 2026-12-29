"use client";
import { StaffAssignmentDialog } from "./staff-assignment-dialog";
import { StaffEventPicker } from "./staff-event-picker";
import { TeamRoles } from "./team-roles";
import { TeamPerformance } from "./team-performance";
import { legacyPermissions, legacyRole, roleForStaff, useTeamRoles } from "@/lib/planner-roles";
import { TeamSummary } from "./team-summary";
import { useState } from "react";
import { Plus } from "@/components/ui/icons";
import { Button } from "@/components/ui/button";
import { StaffDetailView } from "./staff-detail-view";
import { AttentionTaskDialog } from "../attention-task-dialog";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { DeleteConfirmation } from "@/components/ui/delete-confirmation";
import { usePlannerTeam, removePlannerTeamMember, type PlannerTeamMember } from "@/lib/planner-team";
import { usePlannerEvents } from "@/lib/planner-events";
import { currencies } from "@/lib/planner-budget";
import { useBusinessWorkspace, useBusinessViewer, offboardBusinessStaff, rolePermissions, saveStaffDetail, staffPermissions, type StaffDetail } from "@/lib/planner-business-workspace";
import { ServiceDialog } from "../guest-services/service-ui";
import { BusinessHeader, BusinessTabs } from "./business-ui";
import { AddStaffDialog } from "./add-staff-dialog";
import { StaffPayrollTable } from "./staff-payroll-table";
const defaultDetail: StaffDetail = { role: "Assistant", email: "", salary: 0, currency: "NGN", permissions: rolePermissions.Assistant };
export function BusinessTeam() {
  const roles = useTeamRoles();
  const members = usePlannerTeam(), events = usePlannerEvents(), store = useBusinessWorkspace(), viewer = useBusinessViewer();
  const [tab, setTab] = useState("staff"), [adding, setAdding] = useState(false), [error, setError] = useState(""), [removing, setRemoving] = useState<string | null>(null);
  const [editing, setEditing] = useState<PlannerTeamMember | null>(null);
  const [assigning, setAssigning] = useState<PlannerTeamMember>(), [notice, setNotice] = useState("");
  const [staffFilter,setStaffFilter]=useState("all"),[personId,setPersonId]=useState<string>(),[selectedTask,setSelectedTask]=useState<{eventId:string;taskId:string}>();
  const owner = viewer === "owner", staff = members.filter(member => !member.isOwner);
  const displayRole = (detail: StaffDetail) => roleForStaff(roles,detail)?.name || detail.role;
  const person=members.find(member=>member.id===personId),taskEvent=events.find(event=>event.id===selectedTask?.eventId),task=taskEvent?.sections.tasks.find(task=>task.id===selectedTask?.taskId);
  return <div className="mx-auto min-w-0 max-w-7xl space-y-5"><BusinessHeader title="Your team" description="The people who run events with you." action={owner && tab !== "roles" ? <Button size="sm" leadingIcon={<Plus className="size-4" />} onClick={() => { setAdding(true); setError(""); }}>Add staff</Button> : undefined} /><BusinessTabs label="Team sections" value={tab} onChange={setTab} items={[{ value: "staff", label: "Staff & payroll" }, { value: "roles", label: "Roles & permissions" }, { value: "performance", label: "Performance" }]} />
    {owner&&tab==="staff"&&<TeamSummary onEdit={setEditing} staff={staff} details={store.staff} readyFilter={staffFilter==="ready"} onStaff={()=>setStaffFilter(value=>value==="ready"?"all":"ready")} />}
    {notice && <p role="status" className="rounded-xl bg-[#eaf3ed] px-4 py-3 text-sm text-brand-primary">{notice}</p>}
    {error && <p role="alert" className="text-sm text-error">{error}</p>}
    {tab === "staff" ? <StaffPayrollTable staff={staff} details={store.staff} events={events} owner={owner} viewer={viewer} filter={staffFilter} onFilter={setStaffFilter} roleName={displayRole} onOpen={setPersonId} onEdit={setEditing} onAssign={setAssigning} onRemove={setRemoving} /> : tab === "roles" ? <TeamRoles onAssign={setAssigning} onEditStaff={setEditing} onOpenStaff={()=>{setTab("staff");setStaffFilter("all");}} /> : <TeamPerformance onOpenStaff={setPersonId} />}
    {adding && <AddStaffDialog onClose={()=>setAdding(false)} onAdded={()=>setStaffFilter("invited")} />}
    {person&&(owner||viewer===person.id)&&<StaffDetailView member={person} detail={store.staff[person.id]||defaultDetail} events={events} owner={owner} covered={Boolean(editing||selectedTask||assigning)} onClose={()=>setPersonId(undefined)} onAssignEvents={()=>setAssigning(person)} onChangeRole={()=>{setEditing(person);}} onOpenTask={(eventId,taskId)=>{setSelectedTask({eventId,taskId});}} />}
    {assigning && owner && <StaffAssignmentDialog key={assigning.id} member={assigning} onClose={()=>setAssigning(undefined)} onSaved={name=>setNotice(`Event assignments saved for ${name}.`)} />}
    {taskEvent&&task&&<AttentionTaskDialog task={task} event={taskEvent} onClose={()=>setSelectedTask(undefined)} onCompleted={()=>{}} />}
    {editing && owner && <StaffEditor member={editing} initial={store.staff[editing.id] || defaultDetail} onClose={() => setEditing(null)} />}
    <DeleteConfirmation open={Boolean(removing)} onOpenChange={open => { if (!open) setRemoving(null); }} title="Remove staff member?" description="Existing event work and private check-in records remain. This removes their name from the active team." error={error} onConfirm={() => { try { if (!owner) throw Error("Only the owner can remove staff."); offboardBusinessStaff(removing!); removePlannerTeamMember(removing!); setRemoving(null); setError(""); return true; } catch (problem) { setError(problem instanceof Error ? problem.message : "Could not remove staff."); return false; } }} />
  </div>;
}
function StaffEditor({member,initial,onClose}:{member:PlannerTeamMember;initial:StaffDetail;onClose:()=>void}) {
 const roles=useTeamRoles(), events=usePlannerEvents();
 const [detail,setDetail]=useState(initial),[error,setError]=useState("");
 return <ServiceDialog title="Edit staff details" description={member.name} onClose={onClose} footer={<div className="flex justify-end gap-2"><Button variant="outline" onClick={onClose}>Cancel</Button><Button type="submit" form="staff-details-form">Save staff details</Button></div>}>
  <form id="staff-details-form" className="space-y-6" onSubmit={event=>{event.preventDefault();try{saveStaffDetail(member.id,detail);onClose();}catch(problem){setError(problem instanceof Error?problem.message:"Could not save staff details.");}}}>
   <section className="space-y-4"><h3 className="text-base font-semibold">Contact details</h3><Input label="Email" type="email" value={detail.email} onChange={event=>setDetail({...detail,email:event.target.value})} /><Input label="Phone / WhatsApp" type="tel" optional value={detail.phone||""} onChange={event=>setDetail({...detail,phone:event.target.value})} /></section>
   <section className="space-y-4 border-t border-border-subtle pt-5"><h3 className="text-base font-semibold">Role & access</h3><Select label="Role" value={detail.roleId||`legacy:${detail.role}`} onValueChange={value=>{const role=roles.find(role=>role.id===value);if(role)setDetail({...detail,roleId:role.id,role:legacyRole(role),permissions:legacyPermissions(role),eventScope:role.scope});else {const name=value.replace("legacy:","") as StaffDetail["role"];setDetail({...detail,roleId:undefined,role:name,permissions:[...rolePermissions[name]]});}}} options={[...roles.map(role=>({value:role.id,label:role.name})),...Object.keys(rolePermissions).map(value=>({value:`legacy:${value}`,label:value}))]} /><Select label="Events they can see" disabled={detail.roleId==="super-admin"} value={roleForStaff(roles,detail)?.scope||detail.eventScope||"assigned"} onValueChange={value=>setDetail({...detail,eventScope:value as "assigned"|"all"})} options={[{value:"assigned",label:"Assigned events only"},{value:"all",label:"All events"}]} />{detail.roleId === "super-admin" ? <p className="text-sm text-text-secondary">Super admin has full access to all events. This access cannot be restricted.</p> : (detail.eventScope||roleForStaff(roles,detail)?.scope||"assigned")==="assigned" && <StaffEventPicker events={events} member={member} selected={detail.assignedEventIds||[]} onChange={ids=>setDetail({...detail,assignedEventIds:ids})} />}{detail.roleId?<p className="text-sm leading-6 text-text-secondary">{roles.find(role=>role.id===detail.roleId)?.description} Manage this role in Roles & permissions.</p>:<fieldset><legend className="mb-2 text-sm font-medium text-text-secondary">Planning permissions</legend><div className="divide-y divide-border-subtle rounded-xl border border-border-subtle px-3">{staffPermissions.map(permission=><label key={permission} className="flex min-h-11 cursor-pointer items-center gap-3 py-2 text-sm"><input type="checkbox" className="size-6 accent-[#254e3f]" checked={detail.permissions.includes(permission)} onChange={event=>setDetail({...detail,permissions:event.target.checked?[...detail.permissions,permission]:detail.permissions.filter(value=>value!==permission)})} />{permission}</label>)}</div></fieldset>}</section>
   <section className="space-y-4 border-t border-border-subtle pt-5"><h3 className="text-base font-semibold">Pay & readiness</h3>
    <Select label="Staff status" value={detail.payroll?.status||"joined"} onValueChange={value=>setDetail({...detail,payroll:{frequency:"monthly",nimiWeeklyLimit:0,...detail.payroll,status:value as "joined"|"invited"}})} options={[{value:"joined",label:"Joined"},{value:"invited",label:"Invited"}]} />
    <div className="grid gap-3 sm:grid-cols-2"><Input label="Salary amount" type="number" min="0" step="0.01" value={detail.salary||""} onChange={event=>setDetail({...detail,salary:Number(event.target.value)})} /><Select label="Currency" value={detail.currency} onValueChange={value=>setDetail({...detail,currency:value})} options={currencies.map(item=>({value:item.code,label:item.code}))} /></div>
    <Select label="Pay schedule" value={detail.payroll?.frequency||"monthly"} onValueChange={value=>setDetail({...detail,payroll:{status:"joined",nimiWeeklyLimit:0,...detail.payroll,frequency:value as "monthly"|"fortnightly"|"contract"}})} options={[{value:"monthly",label:"Monthly"},{value:"fortnightly",label:"Every two weeks"},{value:"contract",label:"Contract"}]} />
    <div className="grid gap-3 sm:grid-cols-2"><Input type="date" label="Next pay date" optional value={detail.payroll?.nextPayDate||""} onChange={event=>setDetail({...detail,payroll:{status:"joined",frequency:"monthly",nimiWeeklyLimit:0,...detail.payroll,nextPayDate:event.target.value}})} />{detail.payroll?.frequency==="contract"&&<Input type="date" label="Contract end date" required value={detail.payroll?.contractEnd||""} onChange={event=>setDetail({...detail,payroll:{status:"joined",frequency:"contract",nimiWeeklyLimit:0,...detail.payroll,contractEnd:event.target.value}})} />}</div>
    <Input label="Nimi credits per week" helperText="Leave empty to keep Nimi off for this person." type="number" min="0" step="0.01" value={detail.payroll?.nimiWeeklyLimit||""} onChange={event=>setDetail({...detail,payroll:{status:"joined",frequency:"monthly",...detail.payroll,nimiWeeklyLimit:Number(event.target.value)}})} />
    <Input label="Nimi credits per month" type="number" min="0" step="0.01" value={detail.payroll?.nimiMonthlyLimit||""} onChange={event=>setDetail({...detail,payroll:{status:"joined",frequency:"monthly",nimiWeeklyLimit:0,...detail.payroll,nimiMonthlyLimit:Number(event.target.value)}})} />
    <Textarea label="Staff notes" optional maxLength={3000} value={detail.notes||""} onChange={event=>setDetail({...detail,notes:event.target.value})} />
   </section>
   <section className="space-y-4 border-t border-border-subtle pt-5"><h3 className="text-base font-semibold">Bank details</h3><p className="text-sm text-text-secondary">Keep the bank, account name and last four digits. Confirm full payment details privately.</p>{([['name','Bank'],['holder','Account name'],['last4','Last four digits']] as const).map(([key,label])=><Input key={key} label={label} optional maxLength={key==='last4'?4:100} inputMode={key==='last4'?'numeric':undefined} value={detail.payroll?.bank?.[key]||""} onChange={event=>{const bank={name:"",holder:"",last4:"",...detail.payroll?.bank,[key]:event.target.value};setDetail({...detail,payroll:{status:"joined",frequency:"monthly",nimiWeeklyLimit:0,...detail.payroll,bank:Object.values(bank).some(Boolean)?bank:undefined}});}} />)}{detail.payroll?.bank&&<Button variant="outline" size="sm" onClick={()=>setDetail({...detail,payroll:{...detail.payroll!,bank:undefined}})}>Remove bank details</Button>}</section>
   {error&&<p role="alert" className="text-sm text-error">{error}</p>}
  </form>
 </ServiceDialog>;
}
