"use client";
import { useEffect, useState } from "react";
import { Plus, Trash2 } from "@/components/ui/icons";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { controlPostContacts, controlPostPlan, controlPostPoint, eventControlRoom, isControlTeamMember, saveControlPost, type ControlArea, type ControlContact, type ControlCrew } from "@/lib/event-control-room";
import type { ControlPostDraft } from "@/lib/control-room-preview";
import type { PlannerEvent } from "@/lib/planner-events";
import type { ServiceSave } from "../guest-services/service-option-dialog";

export function ControlPostEditor({ event, post, save, disabled, onPreview, team = [] }: { event: PlannerEvent; post: ControlArea; save: ServiceSave; disabled: boolean; onPreview?: (post: ControlPostDraft) => void; team?: ControlCrew[] }) {
  const room = eventControlRoom(event);
  const initialPoint = controlPostPoint(room, post);
  const [source, setSource] = useState(() => {
    if (initialPoint.crewId?.startsWith("post:") || (initialPoint.name && !initialPoint.crewId)) return "manual";
    if (initialPoint.crewId) return isControlTeamMember(initialPoint.crewId) ? "team" : "crew";
    return team.length ? "team" : "manual";
  });
  const [pickedId, setPickedId] = useState(initialPoint.crewId ?? "");
  const [manual, setManual] = useState(() => ({ name: initialPoint.name, phone: initialPoint.phone }));
  const [backup, setBackup] = useState(post.backup || "");
  const [contacts, setContacts] = useState(() => controlPostContacts(post));
  const [contact, setContact] = useState({ name: "", role: "", phone: "" });
  const [plan, setPlan] = useState(() => controlPostPlan(post));
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);
  const teamChoices = [...team, ...room.crew.filter(person => isControlTeamMember(person.id) && person.id === pickedId && !team.some(member => member.id === person.id))];
  const outsideCrew = room.crew.filter(person => !isControlTeamMember(person.id) && !person.id.startsWith("post:"));
  const choices = source === "team" ? teamChoices : outsideCrew;
  const selected = source === "manual" ? undefined : choices.find(person => person.id === pickedId);
  const crewId = selected?.id;
  const pointName = source === "manual" ? manual.name : selected?.name ?? "";
  const pointPhone = source === "manual" ? manual.phone : selected?.phone ?? "";
  useEffect(() => {
    onPreview?.({ id: post.id, title: post.title, pointPerson: { crewId, name: pointName, phone: pointPhone }, backup, contacts, plan });
  }, [onPreview, post.id, post.title, crewId, pointName, pointPhone, backup, contacts, plan]);
  function addContact(): ControlContact[] | null {
    if (contacts.length >= 3) { setError("Keep up to three contacts per post."); return null; }
    if (!contact.name.trim() || !/^\+?[\d ()-]{5,}$/.test(contact.phone)) { setError("Add a contact name and a valid phone number."); return null; }
    const next = [...contacts, { ...contact, id: crypto.randomUUID() }];
    setContacts(next); setContact({ name: "", role: "", phone: "" }); setError(""); setSaved(false);
    return next;
  }
  return <form onChange={() => setSaved(false)} className="space-y-5 border-t border-border-subtle bg-[#f7f8f7] p-4 sm:p-5" onSubmit={e => {
    e.preventDefault();
    let next = contacts;
    if (contact.name || contact.role || contact.phone) { const added = addContact(); if (!added) return; next = added; }
    const draft = { ...post, pointPerson: { crewId, name: pointName, phone: pointPhone }, backup, contacts: next, plan };
    const selectedStaff = source === "team" ? selected : undefined;
    try { saveControlPost(event, draft, selectedStaff); if (save(current => {
      const latest = eventControlRoom(current).areas.find(area => area.id === post.id);
      if (!latest) throw Error("This post is no longer available.");
      return saveControlPost(current, { ...latest, pointPerson: draft.pointPerson, backup, contacts: next, plan }, selectedStaff);
    })) { setError(""); setSaved(true); } else setError("Could not save this post. Your changes are still here."); }
    catch (problem) { setError(problem instanceof Error ? problem.message : "Check the post details."); }
  }}><fieldset disabled={disabled} className="space-y-4">
    <section className="space-y-2.5">
      <h4 className="text-[11px] font-semibold uppercase tracking-wide text-text-tertiary">Point person</h4>
      <div className="grid items-start gap-2.5 sm:grid-cols-[minmax(8.5rem,.8fr)_minmax(0,1fr)_minmax(0,1fr)]">
        <Select disabled={disabled} ariaLabel="Point person source" value={source} onValueChange={value => {
          setSource(value);
          setPickedId("");
          setSaved(false);
        }} options={[
          ...(teamChoices.length ? [{ value: "team", label: "From Team" }] : []),
          ...(outsideCrew.length ? [{ value: "crew", label: "Day-of crew" }] : []),
          { value: "manual", label: "No account" },
        ]} />
        {source === "manual" ? <>
          <Input aria-label="Point person name" placeholder="Name" maxLength={80} value={manual.name} onChange={e => setManual({ ...manual, name: e.target.value })} />
          <Input aria-label="Point person phone" type="tel" placeholder="Phone / WhatsApp" value={manual.phone} onChange={e => setManual({ ...manual, phone: e.target.value })} />
        </> : <>
          <Select disabled={disabled} ariaLabel={`Point person for ${post.title}`} value={selected?.id ?? ""} placeholder={source === "team" ? "Pick from Team" : "Pick from day-of crew"} onValueChange={value => { setPickedId(value); setSaved(false); }} options={choices.map(person => ({ value: person.id, label: person.name }))} />
          {selected && <p className="self-center break-words text-xs text-text-secondary">{pointPhone || (source === "team" ? "No phone saved in Team" : "No phone saved")}</p>}
        </>}
      </div>
      <Input aria-label="Optional backup" placeholder="Optional backup" maxLength={120} value={backup} onChange={e => setBackup(e.target.value)} className="max-w-sm" />
    </section>
    <section className="space-y-2"><h4 className="text-[11px] font-semibold uppercase tracking-wide text-text-tertiary">Who to call <span className="font-normal">(up to 3 · tap to call on the day)</span></h4>
      {contacts.map(item => <div key={item.id} className="flex items-center justify-between gap-3 rounded-xl border border-border-subtle px-3 py-2"><p className="text-xs">{item.name}<span className="text-text-tertiary">{item.role && ` · ${item.role}`} · {item.phone}</span></p><button type="button" aria-label={`Delete contact ${item.name}`} onClick={() => { setContacts(contacts.filter(contact => contact.id !== item.id)); setSaved(false); }} className="rounded-lg p-2 text-error hover:bg-error-soft"><Trash2 className="size-4" /></button></div>)}
      {contacts.length < 3 && <div className="grid items-start gap-2 sm:grid-cols-[1fr_1fr_1.2fr_auto]"><Input aria-label="Contact name" placeholder="Name" value={contact.name} maxLength={80} onChange={e => setContact({ ...contact, name: e.target.value })} /><Input aria-label="Contact role" placeholder="Role" value={contact.role} maxLength={80} onChange={e => setContact({ ...contact, role: e.target.value })} /><Input aria-label="Contact phone" placeholder="Phone / WhatsApp" type="tel" value={contact.phone} onChange={e => setContact({ ...contact, phone: e.target.value })} /><Button variant="outline" type="button" disabled={!contact.name.trim() || !contact.phone.trim()} leadingIcon={<Plus className="size-4" />} onClick={addContact}>Add</Button></div>}
    </section>
    <Textarea label="If it goes wrong" placeholder="Two or three lines of plan, in plain words." maxLength={2000} value={plan} onChange={e => setPlan(e.target.value)} rows={3} />
    <div className="flex flex-wrap items-center gap-3"><Button size="sm" type="submit">Save post</Button>{saved && <p role="status" className="text-xs text-success">Post saved</p>}</div>
    {error && <p role="alert" className="text-sm text-error">{error}</p>}
  </fieldset></form>;
}
