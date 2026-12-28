"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { UsersRound, Check } from "@/components/ui/icons";
import { eventAreaAvailable, eventAreas, getAreaAccess, type AreaAccess, type EventArea, type EventPartner, type PartnerProfile } from "@/lib/event-access";
import type { PlannerEvent } from "@/lib/planner-events";
import { cn } from "@/lib/utils/cn";
import { ServiceDialog } from "../guest-services/service-ui";
import { AccessGrants, AccessLevelChip } from "./access-grants";

const previewAccounts: PartnerProfile[] = [
  { accountId: "tammy-travel", name: "Tammy Bello", business: "Tammy Travel Concierge" },
  { accountId: "dara-occasions", name: "Dara Williams", business: "Dara Occasions" },
  { accountId: "chioma-studio", name: "Chioma Okafor", business: "The Guest Studio" },
];

export function PartnerInviteDialog({ event, actor, preselected, existing, onClose, onSave }: {
  event: PlannerEvent; actor: "client" | "planner"; preselected?: EventArea; existing?: EventPartner;
  onClose: () => void; onSave: (profile: PartnerProfile, grants: AreaAccess, role: EventPartner["role"]) => string | undefined;
}) {
  const [step, setStep] = useState(existing ? 1 : 0);
  const [search, setSearch] = useState("");
  const [person, setPerson] = useState<PartnerProfile | undefined>(existing);
  const [role, setRole] = useState<EventPartner["role"]>(existing?.role ?? "partner");
  const [access, setAccess] = useState<AreaAccess>(existing?.access ?? (preselected && preselected !== "proposal" && preselected !== "notes" ? { [preselected]: getAreaAccess(event, actor, preselected) } : {}));
  const [error, setError] = useState("");
  const granted = eventAreas.filter(([area]) => access[area] && access[area] !== "none");
  const people = previewAccounts.filter(profile => `${profile.name} ${profile.business}`.toLowerCase().includes(search.trim().toLowerCase()));
  function next() {
    if (!person) return;
    if (step < 2) { setStep(step + 1); return; }
    const problem = onSave(person, access, role);
    if (problem) setError(problem);
  }
  return <ServiceDialog wide title={existing ? "Edit access" : "Invite a partner"} description={event.name} onClose={onClose}
    footer={<div className="flex flex-wrap justify-between gap-2">
      <Button variant="outline" onClick={() => step > (existing ? 1 : 0) ? setStep(step - 1) : onClose()}>{step > (existing ? 1 : 0) ? "Back" : "Cancel"}</Button>
      <Button disabled={!person || step > 0 && !granted.length} onClick={next}>{step === 2 ? existing ? "Save access" : "Create invite" : "Continue"}</Button>
    </div>}>
    <ol className="mb-5 grid grid-cols-3 gap-2">
      {["Who", "Access", "Check"].map((label, index) => <li key={label} aria-current={step === index ? "step" : undefined} className={cn("border-b-2 px-2 pb-2 text-sm", index === step ? "border-brand-primary font-semibold text-brand-primary" : "border-border-subtle text-text-secondary")}>{label}</li>)}
    </ol>
    {step === 0 && <div className="space-y-3">
      <Input label="Find a planner account" placeholder="Search by name or business" value={search} onChange={e => setSearch(e.target.value)} />
      <div className="space-y-2">
        {people.map(profile => <button key={profile.accountId} type="button" aria-pressed={profile.accountId === person?.accountId} className={cn("flex w-full items-center gap-3 rounded-xl border px-3 py-3 text-left", profile.accountId === person?.accountId ? "border-[#a4c2ac] bg-[#eff7f0]" : "border-border-subtle hover:bg-background-subtle")} onClick={() => setPerson(profile)}>
          <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-[#eaf2ec] text-brand-primary"><UsersRound className="size-4" /></span>
          <span className="flex-1"><strong className="block text-sm">{profile.name}</strong><span className="text-sm text-text-secondary">{profile.business}</span></span>
          {person?.accountId === profile.accountId && <Check className="size-4 text-brand-primary" />}
        </button>)}
        {!people.length && <p className="rounded-xl border border-border-subtle p-4 text-sm text-text-secondary">No preview accounts match your search.</p>}
      </div>
      {actor === "client" && <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={role === "collaborator"} onChange={e => setRole(e.target.checked ? "collaborator" : "partner")} />Invite as a client collaborator</label>}
    </div>}
    {step === 1 && <div className="space-y-4">
      <p className="text-sm text-text-secondary">Choose what <strong className="text-text-primary">{person?.name}</strong> can see and edit.</p>
      <AccessGrants event={event} actor={actor} value={access} onChange={setAccess} />
    </div>}
    {step === 2 && <div className="space-y-4">
      <div className="rounded-xl border border-[#d9e5db] bg-[#f3f8f3] p-4"><p className="text-sm font-semibold">{person?.name}</p><p className="mt-1 text-sm text-text-secondary">{person?.business} · {role === "partner" ? "Partner" : "Collaborator"}</p></div>
      <dl className="divide-y divide-border-subtle rounded-xl border border-border-subtle px-4">
        {eventAreas.filter(([area]) => area !== "control-room" && eventAreaAvailable(event, area)).map(([area, label]) => <div key={area} className="flex items-center justify-between gap-3 py-3 text-sm"><dt>{label}</dt><dd><AccessLevelChip value={access[area] ?? "none"} /></dd></div>)}
      </dl>
      <p className="text-sm leading-5 text-text-secondary">Inviting uses no credits. The client can change or remove access at any time.</p>
    </div>}
    {error && <p role="alert" className="mt-4 rounded-xl bg-error-soft p-3 text-sm text-error">{error}</p>}
  </ServiceDialog>;
}
