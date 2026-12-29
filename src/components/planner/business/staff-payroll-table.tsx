"use client";
import { useId, useState } from "react";
import { ArrowRight, ChevronRight, Copy, Mail, Search } from "@/components/ui/icons";
import { ActionMenu, actionMenuItemClassName } from "@/components/ui/action-menu";
import { Button } from "@/components/ui/button";
import { SearchInput } from "@/components/ui/search-input";
import { Input } from "@/components/ui/input";
import { BusinessTabs, businessPanel } from "./business-ui";
import { ServiceDialog } from "../guest-services/service-ui";
import type { PlannerTeamMember } from "@/lib/planner-team";
import type { PlannerEvent } from "@/lib/planner-events";
import { staffAssignedToEvent } from "@/lib/staff-event-assignments";
import { formatShortEventDate } from "@/lib/planner-events";
import type { StaffDetail } from "@/lib/planner-business-workspace";
import { formatBudgetMoney } from "@/lib/planner-budget";
import { staffReadiness, salaryCadence, usePayroll, joinPayrollWaitlist } from "@/lib/planner-payroll";
import { usePlannerProfile } from "@/lib/planner-business";
import { cn } from "@/lib/utils/cn";

import { StaffPaymentDialog } from "./staff-payment-dialog";

const colors = ["#405de2", "#2e8050", "#e58b00", "#28859e", "#ba4b85"];
type Action = "pay" | "record" | "history" | "details" | "invite";
export function StaffPayrollTable({ staff, details, events, owner, viewer, filter, onFilter, roleName, onOpen, onEdit, onAssign, onRemove }: {
  staff: PlannerTeamMember[]; details: Record<string, StaffDetail>; events: readonly PlannerEvent[]; owner: boolean; viewer: string;
  filter: string; onFilter: (value: string) => void; roleName: (detail: StaffDetail) => string;
  onAssign: (member: PlannerTeamMember) => void;
  onOpen: (id: string) => void; onEdit: (member: PlannerTeamMember) => void; onRemove: (id: string) => void;
}) {
  const [query, setQuery] = useState(""), [action, setAction] = useState<{ member: PlannerTeamMember; kind: Action }>();
  const [waitlist, setWaitlist] = useState(false), [email, setEmail] = useState(""), [error, setError] = useState("");
  const rowHintId = useId();
  const payroll = usePayroll(), profile = usePlannerProfile();
  const filtered = staff.filter(member => {
    const detail = details[member.id];
    return (filter === "all" || staffReadiness(detail) === filter) && `${member.name} ${detail?.email || ""} ${detail ? roleName(detail) : "Assistant"}`.toLowerCase().includes(query.trim().toLowerCase());
  });
  return <section aria-label="Staff and payroll" className="min-w-0 space-y-4">
    {owner && <div className="flex justify-end"><button type="button" className="inline-flex min-h-9 items-center gap-1.5 text-sm text-text-secondary hover:text-brand-primary" onClick={() => { setEmail(profile.email || ""); setError(""); setWaitlist(true); }}>{payroll.waitlistEmail ? "Payroll waitlist joined" : "Want salaries paid automatically?"} <span className="font-semibold">{payroll.waitlistEmail ? "View details" : "Join the list"}</span><ArrowRight className="size-4" /></button></div>}
    <div className="flex flex-wrap items-center justify-between gap-3">
      <BusinessTabs label="Staff readiness" level={2} value={filter} onChange={onFilter} items={[{ value: "all", label: "All" }, { value: "ready", label: "Ready" }, { value: "joined", label: "Joined" }, { value: "invited", label: "Invited" }]} />
      <div className="w-full sm:w-64"><SearchInput aria-label="Search staff" placeholder="Search staff" value={query} onChange={event => setQuery(event.target.value)} onClear={() => setQuery("")} /></div>
    </div>
    <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-text-secondary"><p id={rowHintId}>{owner ? "Select a staff row to view their details." : "Select your row to view your details."}</p><p className="text-text-tertiary lg:hidden">Scroll across for pay and actions →</p></div>
    <div className={cn(businessPanel, "overflow-hidden")}><div tabIndex={0} role="region" aria-label="Scrollable staff payroll table" className="relative overflow-x-auto focus-visible:outline-2 focus-visible:outline-brand-primary"><table className="w-full min-w-[1120px] table-fixed text-left text-sm" aria-label="Staff payroll" aria-describedby={rowHintId}>
      <colgroup>{[23,16,10,8,19,15,21,6].map((width,index) => <col key={index} style={{ width: `${width / 1.18}%` }} />)}</colgroup>
      <thead className="border-b border-border-subtle bg-[#f7f8fa] text-xs uppercase tracking-wide text-text-tertiary"><tr>{["Name", "Role", "Nimi", "Events", "Salary", "Next pay", "Readiness"].map(label => <th scope="col" key={label} className="whitespace-nowrap px-4 py-4 font-medium">{label}</th>)}<th scope="col" className="relative px-2"><span className="sr-only">Actions</span></th></tr></thead>
      <tbody className="divide-y divide-border-subtle">{filtered.map(member => {
        const detail = details[member.id], canView = owner || viewer === member.id, readiness = staffReadiness(detail);
        const count = events.filter(event => !event.cancelledAt && event.stage !== "prospect" && staffAssignedToEvent(member, event, detail)).length;
        const date = readiness === "invited" ? "" : detail?.payroll?.nextPayDate || (detail?.payroll?.frequency === "contract" ? detail.payroll.contractEnd : payroll.nextDate);
        const color = colors[staff.findIndex(person => person.id === member.id) % colors.length];
        return <tr key={member.id} className={cn("group h-[88px] bg-white transition-colors", canView && "cursor-pointer hover:bg-[#f7f7f7] focus-within:bg-[#f7f7f7]")} onClick={event => {
          if (!canView || event.defaultPrevented || (event.target instanceof Element && event.target.closest('button, a, input, select, textarea, [role="button"], [role="menu"], [role="dialog"]')) || window.getSelection()?.toString()) return;
          onOpen(member.id);
        }}>
          <td className="px-4 py-4"><div className="flex items-center gap-3"><span aria-hidden="true" style={{ backgroundColor: color }} className="grid size-10 shrink-0 place-items-center rounded-full text-sm font-medium text-white">{member.name.split(/\s+/).slice(0,2).map(word => word[0]).join("")}</span><button type="button" disabled={!canView} aria-haspopup={canView ? "dialog" : undefined} onClick={() => onOpen(member.id)} className="flex min-h-9 min-w-0 items-center gap-2 rounded-md text-left text-sm font-semibold text-text-primary hover:text-brand-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-primary disabled:cursor-default disabled:hover:text-text-primary">{member.name}{canView && <ChevronRight aria-hidden="true" className="size-4 shrink-0 text-text-tertiary group-hover:text-brand-primary" />}</button></div></td>
          <td className="px-4 py-4"><span className="inline-flex max-w-full rounded-full border border-[#e1e3ea] bg-[#f5f5f7] px-2.5 py-1 text-sm text-text-primary">{detail ? roleName(detail) : "Assistant"}</span></td>
          <td className="whitespace-nowrap px-4 py-4 tabular-nums text-text-secondary">{canView ? detail?.payroll?.nimiWeeklyLimit ? `${detail.payroll.nimiWeeklyLimit.toFixed(2)} / wk` : "Off" : "Private"}</td>
          <td className="px-4 py-4 tabular-nums text-text-secondary">{owner ? <button type="button" aria-label={`Assign events to ${member.name}`} onClick={() => onAssign(member)} className="min-h-9 min-w-9 rounded-lg px-2 font-medium text-brand-primary underline decoration-border-strong underline-offset-4 hover:bg-[#eaf3ed]">{count}</button> : count}</td>
          <td className="px-4 py-4">{canView ? <><span className="block whitespace-nowrap text-base tabular-nums">{detail?.salary ? formatBudgetMoney(detail.salary, detail.currency) : "Not set"}</span>{detail?.salary > 0 && <span className="mt-0.5 block text-sm text-text-tertiary">{salaryCadence(detail)}{detail.payroll?.frequency === "contract" && detail.payroll.contractEnd ? `, to ${formatShortEventDate(detail.payroll.contractEnd)}` : ""}</span>}</> : <span className="text-text-tertiary">Private</span>}</td>
          <td className="px-4 py-4 whitespace-nowrap">{canView && date ? formatShortEventDate(date) : "—"}</td>
          <td className="px-4 py-4"><span className={cn("flex items-center gap-2 text-sm", readiness === "ready" ? "text-[#208853]" : readiness === "invited" ? "text-text-tertiary" : "text-[#a76b08]")}><span aria-hidden="true" className="size-2 shrink-0 rounded-full bg-current" />{readiness === "ready" ? "Ready to pay" : readiness === "invited" ? "Invited" : detail?.payroll?.bank ? "Joined · pay not set" : "Joined · no bank details"}</span>{owner && readiness !== "ready" && <button type="button" className="min-h-9 text-left text-sm font-medium text-text-primary underline decoration-border-strong underline-offset-4 hover:text-brand-primary" onClick={() => setAction({ member, kind: readiness === "invited" ? "invite" : "details" })}>{readiness === "invited" ? "Resend invite" : "Ask for details"}</button>}</td>
          <td className="px-2 py-4">{canView && <ActionMenu label={`Actions for ${member.name}`} triggerClassName="border border-border-subtle bg-white" contentClassName="w-64" items={owner ? [
            { label: "Make a payment", onSelect: () => setAction({ member, kind: "pay" }) },
            { label: "Mark as paid elsewhere", onSelect: () => setAction({ member, kind: "record" }) },
            { label: "Payment history", onSelect: () => setAction({ member, kind: "history" }) },
            { label: "Assign events", onSelect: () => onAssign(member) },
          ] : [{ label: "Payment history", onSelect: () => setAction({ member, kind: "history" }) }]}>{owner && <><div role="separator" className="my-1 border-t border-border-subtle" /><button type="button" role="menuitem" className={actionMenuItemClassName} onClick={() => onEdit(member)}>Edit</button><button type="button" role="menuitem" className={cn(actionMenuItemClassName,"text-error hover:bg-error-soft focus:bg-error-soft")} onClick={() => onRemove(member.id)}>Remove</button></>}</ActionMenu>}</td>
        </tr>;
      })}{!filtered.length && <tr><td colSpan={8} className="p-10 text-center"><Search className="mx-auto size-6 text-text-tertiary" /><p className="mt-3 text-base font-semibold">{staff.length ? "No staff match these filters" : "Your team starts here"}</p><p className="mt-1 text-sm text-text-secondary">{staff.length ? "Try another name or readiness filter." : "Add staff to set up their role and pay."}</p>{staff.length > 0 && <Button className="mt-4" variant="outline" size="sm" onClick={() => { setQuery(""); onFilter("all"); }}>Clear filters</Button>}</td></tr>}</tbody>
    </table></div></div>
    {action && (["pay","record","history"].includes(action.kind) ? <StaffPaymentDialog member={action.member} detail={details[action.member.id]} kind={action.kind as "pay"|"record"|"history"} owner={owner} onClose={()=>setAction(undefined)} onEdit={()=>{onEdit(action.member);setAction(undefined);}} /> : <StaffPayrollAction key={`${action.member.id}-${action.kind}`} member={action.member} detail={details[action.member.id]} kind={action.kind} owner={owner} onClose={() => setAction(undefined)} onEdit={() => { onEdit(action.member); setAction(undefined); }} />)}
    {waitlist && <ServiceDialog title="Automatic salary payments" description="Coming soon. Join the payroll waitlist in this prototype; no email is sent." onClose={() => setWaitlist(false)}><form className="space-y-4" onSubmit={event => { event.preventDefault(); try { joinPayrollWaitlist(email); setWaitlist(false); } catch(problem) { setError(problem instanceof Error ? problem.message : "Could not join the list."); } }}><Input label="Email address" type="email" required value={email} onChange={event => setEmail(event.target.value)} />{error && <p role="alert" className="text-sm text-error">{error}</p>}<div className="flex justify-end gap-2"><Button variant="outline" onClick={() => setWaitlist(false)}>Cancel</Button><Button type="submit">{payroll.waitlistEmail ? "Update email" : "Join the list"}</Button></div></form></ServiceDialog>}
  </section>;
}

function StaffPayrollAction({ member, detail, kind, owner, onClose, onEdit }: { member: PlannerTeamMember; detail?: StaffDetail; kind: Action; owner: boolean; onClose: () => void; onEdit: () => void }) {
  const [error,setError]=useState(""),[notice,setNotice]=useState("");
  const message=kind==="invite"?`Hi ${member.name.split(" ")[0]}, please check your invitation to join our planning team on NXTEVNT. Let me know if you need help getting started.`:`Hi ${member.name.split(" ")[0]}, please share your bank and account details with me privately so I can arrange your pay. Thank you.`;
  return <ServiceDialog title={kind==="invite"?"Resend staff invite":"Ask for payment details"} description={member.name} onClose={onClose}><div className="space-y-5"><p className="text-sm text-text-secondary">Open your email to send this message, or copy it to your preferred channel.</p><div className="select-text rounded-xl border border-border-subtle bg-[#f7f7f7] p-4 text-sm leading-6">{message}</div><div className="flex flex-wrap gap-2"><Button variant="outline" leadingIcon={<Copy className="size-4"/>} onClick={async()=>{try{await navigator.clipboard.writeText(message);setNotice("Copied");setError("");}catch{setError("Could not copy. Select the message and copy it manually.");}}}>Copy message</Button>{detail?.email&&<a className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-border-subtle px-4 text-sm font-semibold text-brand-primary" href={`mailto:${detail.email}?subject=${encodeURIComponent(kind==="invite"?"Your team invitation":"Payment details")}&body=${encodeURIComponent(message)}`}><Mail className="size-4"/>Open email</a>}{owner&&<Button variant="outline" onClick={onEdit}>Edit staff details</Button>}</div>{error&&<p role="alert" className="text-sm text-error">{error}</p>}{notice&&<p role="status" className="text-sm text-brand-primary">{notice}</p>}</div></ServiceDialog>;
}
