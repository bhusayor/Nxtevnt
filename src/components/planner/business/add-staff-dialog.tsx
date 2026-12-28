"use client";
import { useRef, useState } from "react";
import { Check, Copy, Mail } from "@/components/ui/icons";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { ServiceDialog } from "../guest-services/service-ui";
import { usePlannerProfile } from "@/lib/planner-business";
import { StaffEventPicker } from "./staff-event-picker";
import { usePlannerEvents } from "@/lib/planner-events";
import { useTeamRoles } from "@/lib/planner-roles";
import { rolePermissions } from "@/lib/planner-business-workspace";
import { emptyStaffInvitation, prepareStaffInvitation, staffNimiDefaults, type StaffInvitationDraft } from "@/lib/staff-invitations";
import { cn } from "@/lib/utils/cn";

export function AddStaffDialog({ onClose, onAdded }: { onClose:()=>void; onAdded:()=>void }) {
  const profile = usePlannerProfile(), roles = useTeamRoles(), events = usePlannerEvents();
  const [draft,setDraft] = useState(() => emptyStaffInvitation(profile.defaultCurrency || "NGN"));
  const [limitsOpen,setLimitsOpen] = useState(false), [error,setError] = useState(""), [created,setCreated] = useState(false), [copied,setCopied] = useState(false);
  const submitted = useRef(false);
  function update<K extends keyof StaffInvitationDraft>(key:K,value:StaffInvitationDraft[K]) { setDraft(current=>({...current,[key]:value})); setError(""); }
  const defaultLimits = Number(draft.nimiWeekly)===staffNimiDefaults.weekly && Number(draft.nimiMonthly)===staffNimiDefaults.monthly;
  const roleName = roles.find(role=>role.id===draft.role)?.name || draft.role.replace("legacy:","");
  const currencySymbol = new Intl.NumberFormat("en-NG",{style:"currency",currency:draft.currency,currencyDisplay:"narrowSymbol"}).formatToParts(0).find(part=>part.type==="currency")?.value || draft.currency;
  const invitationMessage = `Hi ${draft.name.trim()},\n\nI'd like you to join ${profile.brand || "our planning team"} on NXTEVNT as ${roleName}.\nYou will be able to see ${draft.eventScope==="all"?"all events":"the events assigned to you"}.\n\nPlease reply to this email so we can arrange your access.\n\nThank you,\n${profile.brand || "Your planning team"}`;
  return <ServiceDialog title={created ? "Staff invite prepared" : "Add staff"} description={created ? draft.email.trim() : "Invite someone to help run your events."} wide contentClassName="bg-[#f7f7f7] [&>header]:border-0 [&>footer]:border-0 [&>footer]:bg-[#f7f7f7]" bodyClassName="px-5 pb-5 pt-1 sm:px-7 sm:pb-6" onClose={onClose} footer={created ? <div className="flex justify-end"><Button onClick={onClose}>Done</Button></div> : <div className="flex items-center justify-end gap-3"><Button variant="ghost" onClick={onClose}>Cancel</Button><Button type="submit" form="add-staff-form">Send invite</Button></div>}>
    {created ? <div className="space-y-5"><div className="flex items-start gap-3 rounded-xl border border-border-subtle bg-white p-4"><span className="grid size-9 shrink-0 place-items-center rounded-full bg-[#e7f3ec] text-brand-primary"><Check className="size-5" /></span><div><h3 className="text-base font-semibold">{draft.name.trim()} is in your team</h3><p className="mt-1 text-sm leading-6 text-text-secondary">Their invitation is saved. Email delivery isn’t connected; open your email to send the invitation.</p></div></div><div className="whitespace-pre-wrap rounded-xl border border-border-subtle bg-white p-4 text-sm leading-6">{invitationMessage}</div><div className="flex flex-wrap gap-2"><a className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-brand-primary px-4 text-sm font-semibold text-white" href={`mailto:${encodeURIComponent(draft.email.trim())}?subject=${encodeURIComponent(`Join ${profile.brand || "our team"} on NXTEVNT`)}&body=${encodeURIComponent(invitationMessage)}`}><Mail className="size-4" />Open email</a><Button variant="outline" leadingIcon={<Copy className="size-4" />} onClick={async()=>{try{await navigator.clipboard.writeText(invitationMessage);setCopied(true);setError("");}catch{setError("Could not copy. Select the invitation text and copy it manually.");}}}>{copied?"Copied":"Copy invitation"}</Button></div>{error&&<p role="alert" className="text-sm text-error">{error}</p>}</div> : <form id="add-staff-form" className="space-y-6" onSubmit={event=>{event.preventDefault();if(submitted.current)return;submitted.current=true;try{prepareStaffInvitation(draft);onAdded();setCreated(true);setError("");}catch(problem){submitted.current=false;setError(problem instanceof Error?problem.message:"Could not save this invitation. Please try again.");}}}>
      <div className="grid gap-x-5 gap-y-5 sm:grid-cols-2">
        <Input label="Name" aria-required="true" autoFocus autoComplete="name" placeholder="Full name" maxLength={80} value={draft.name} onChange={event=>update("name",event.target.value)} />
        <Input label="Email" aria-required="true" type="email" autoComplete="email" placeholder="name@email.com" maxLength={254} value={draft.email} onChange={event=>update("email",event.target.value)} />
        <Select label="Role" value={draft.role} onValueChange={value=>{const role=roles.find(role=>role.id===value);setDraft(current=>({...current,role:value,eventScope:role?.scope || "assigned"}));setError("");}} options={[...Object.keys(rolePermissions).map(role=>({value:`legacy:${role}`,label:role})),...roles.map(role=>({value:role.id,label:role.name}))]} />
        <Select label="Events they can see" disabled={draft.role==="super-admin"} value={draft.role==="super-admin"?"all":draft.eventScope} onValueChange={value=>update("eventScope",value as StaffInvitationDraft["eventScope"])} options={[{value:"assigned",label:"Assigned events only"},{value:"all",label:"All events"}]} />
      </div>
      {draft.role === "super-admin" ? <p className="text-sm text-text-secondary">Super admin has full access to all events. This access cannot be restricted.</p> : draft.eventScope === "assigned" && <StaffEventPicker events={events} selected={draft.assignedEventIds || []} onChange={ids=>update("assignedEventIds",ids)} />}
      <fieldset className="space-y-3 [--switch-height:24px] [--switch-width:42px] [--switch-thumb:18px] [--switch-off:3px] [--switch-on:21px]"><legend className="mb-3 text-sm font-medium">Nimi</legend>
        <Switch label="Can use Nimi" className="flex-row-reverse !justify-end !gap-3" checked={draft.nimiEnabled} onCheckedChange={value=>update("nimiEnabled",value)} />
        {draft.nimiEnabled && <div className="flex flex-wrap items-center gap-x-1.5 text-sm leading-6 text-text-tertiary"><span>{Number(draft.nimiWeekly)||0} credits a week · {Number(draft.nimiMonthly).toFixed(2)} a month{defaultLimits?" (team default)":""} ·</span><button type="button" aria-expanded={limitsOpen} aria-controls="staff-nimi-limits" className="min-h-9 font-medium text-brand-primary underline underline-offset-4" onClick={()=>setLimitsOpen(value=>!value)}>{limitsOpen?"Done":"Change"}</button></div>}
        {draft.nimiEnabled && limitsOpen && <div id="staff-nimi-limits" className="grid gap-4 rounded-xl border border-border-subtle bg-white p-4 sm:grid-cols-2"><Input label="Weekly credit limit" type="number" min="0.01" step="0.01" value={draft.nimiWeekly} onChange={event=>update("nimiWeekly",event.target.value)} /><Input label="Monthly credit limit" type="number" min="0.01" step="0.01" value={draft.nimiMonthly} onChange={event=>update("nimiMonthly",event.target.value)} /><p className="text-sm text-text-secondary sm:col-span-2">Both limits apply. Nimi pauses when either is reached.</p></div>}
      </fieldset>
      <section className="space-y-5 border-t border-border-subtle pt-5" aria-labelledby="staff-pay-heading"><div><h3 id="staff-pay-heading" className="text-lg font-semibold">Pay</h3><p className="mt-1 text-sm leading-6 text-text-secondary">Optional. Pay details are private. Bank details can be added after they join.</p></div>
        <div className="grid gap-5 sm:grid-cols-2"><Input label="Salary" type="number" min="0" step="0.01" placeholder={`${currencySymbol} amount`} value={draft.salary} onChange={event=>update("salary",event.target.value)} /><Input label="Next pay date" type="date" value={draft.nextPayDate} onChange={event=>update("nextPayDate",event.target.value)} /></div>
        <fieldset><legend className="mb-2 text-sm font-medium">Pay cadence</legend><div role="group" aria-label="Pay cadence" className="grid grid-cols-3 gap-1 rounded-xl bg-[#edeef0] p-1">{([{value:"monthly",label:"Monthly"},{value:"fortnightly",label:"Every two weeks"},{value:"contract",label:"Per contract"}] as const).map(item=><button key={item.value} type="button" aria-pressed={draft.frequency===item.value} onClick={()=>update("frequency",item.value)} className={cn("min-h-11 rounded-lg px-2 py-2 text-sm font-medium focus-visible:outline-2 focus-visible:outline-brand-primary",draft.frequency===item.value?"bg-white text-text-primary shadow-sm":"text-text-secondary hover:text-brand-primary")}>{item.label}</button>)}</div></fieldset>
        {draft.frequency==="contract" && <Input label="Contract end date" type="date" aria-required="true" value={draft.contractEnd} onChange={event=>update("contractEnd",event.target.value)} />}
        <Textarea label="Notes" placeholder="Optional" rows={3} maxLength={3000} value={draft.notes} onChange={event=>update("notes",event.target.value)} />
      </section>
      {error&&<p role="alert" className="rounded-lg border border-error/20 bg-error-soft px-3 py-2 text-sm text-error">{error}</p>}
    </form>}
  </ServiceDialog>;
}
