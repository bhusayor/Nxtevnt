"use client";
import { useEffect, useState } from "react";
import { Plus, Trash2 } from "@/components/ui/icons";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { controlPostContacts, controlPostPlan, controlPostPoint, eventControlRoom, saveControlPost, type ControlArea, type ControlContact } from "@/lib/event-control-room";
import type { ControlPostDraft } from "@/lib/control-room-preview";
import type { PlannerEvent } from "@/lib/planner-events";
import type { ServiceSave } from "../guest-services/service-option-dialog";

export function ControlPostEditor({ event, post, save, disabled, onPreview }: { event: PlannerEvent; post: ControlArea; save: ServiceSave; disabled: boolean; onPreview?: (post: ControlPostDraft) => void }) {
  const room = eventControlRoom(event);
  const [point, setPoint] = useState(() => controlPostPoint(room, post));
  const [title, setTitle] = useState(post.title);
  const [backup, setBackup] = useState(post.backup || "");
  const [contacts, setContacts] = useState(() => controlPostContacts(post));
  const [contact, setContact] = useState({ name: "", role: "", phone: "" });
  const [plan, setPlan] = useState(() => controlPostPlan(post));
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);
  const external = !point.crewId || point.crewId.startsWith("post:");
  const displayedPoint = external ? point : controlPostPoint(room, { ...post, pointPerson: point });
  useEffect(() => {
    onPreview?.({ id: post.id, title, pointPerson: { ...point, crewId: external ? undefined : point.crewId }, backup, contacts, plan });
  }, [onPreview, post.id, title, point, external, backup, contacts, plan]);
  function addContact(): ControlContact[] | null {
    if (contacts.length >= 3) { setError("Keep up to three contacts per post."); return null; }
    if (!contact.name.trim() || !/^\+?[\d ()-]{5,}$/.test(contact.phone)) { setError("Add a contact name and a valid phone number."); return null; }
    const next = [...contacts, { ...contact, id: crypto.randomUUID() }];
    setContacts(next); setContact({ name: "", role: "", phone: "" }); setError(""); setSaved(false);
    return next;
  }
  return <form onChange={() => setSaved(false)} className="space-y-4 border-t border-border-subtle p-4" onSubmit={e => {
    e.preventDefault();
    let next = contacts;
    if (contact.name || contact.role || contact.phone) { const added = addContact(); if (!added) return; next = added; }
    const draft = { ...post, title, pointPerson: { ...displayedPoint, crewId: external ? undefined : point.crewId }, backup, contacts: next, plan };
    try { saveControlPost(event, draft); if (save(current => {
      const latest = eventControlRoom(current).areas.find(area => area.id === post.id);
      if (!latest) throw Error("This post is no longer available.");
      return saveControlPost(current, { ...latest, title, pointPerson: draft.pointPerson, backup, contacts: next, plan });
    })) { setError(""); setSaved(true); } else setError("Could not save this post. Your changes are still here."); }
    catch (problem) { setError(problem instanceof Error ? problem.message : "Check the post details."); }
  }}><fieldset disabled={disabled} className="space-y-4">
    <Input label="Post name" value={title} maxLength={100} required onChange={e => setTitle(e.target.value)} className="max-w-lg" />
    <section className="space-y-2"><h4 className="text-[11px] font-semibold uppercase tracking-wide text-text-tertiary">Point person</h4><div className="grid items-start gap-3 sm:grid-cols-3">
      <Select ariaLabel={`Point person for ${post.title}`} value={external ? "external" : point.crewId} onValueChange={id => { const person = room.crew.find(person => person.id === id); setPoint(person ? { crewId: person.id, name: person.name, phone: person.phone } : { name: point.name, phone: point.phone }); }} options={[{ value: "external", label: "No account" }, ...room.crew.filter(person => !person.id.startsWith("post:")).map(person => ({ value: person.id, label: person.name }))]} />
      <Input aria-label="Point person name" placeholder="Name" maxLength={80} value={displayedPoint.name} readOnly={!external} onChange={e => setPoint({ ...point, name: e.target.value })} />
      <Input aria-label="Point person phone" type="tel" placeholder="Phone / WhatsApp" value={displayedPoint.phone} readOnly={!external} onChange={e => setPoint({ ...point, phone: e.target.value })} />
    </div><Input aria-label="Optional backup" placeholder="Optional backup — one name" maxLength={120} value={backup} onChange={e => setBackup(e.target.value)} className="max-w-lg" /></section>
    <section className="space-y-2"><h4 className="text-[11px] font-semibold uppercase tracking-wide text-text-tertiary">Who to call <span className="font-normal">(up to 3 · tap to call on the day)</span></h4>
      {contacts.map(item => <div key={item.id} className="flex items-center justify-between gap-3 rounded-xl border border-border-subtle px-3 py-2"><p className="text-xs">{item.name}<span className="text-text-tertiary">{item.role && ` · ${item.role}`} · {item.phone}</span></p><button type="button" aria-label={`Delete contact ${item.name}`} onClick={() => { setContacts(contacts.filter(contact => contact.id !== item.id)); setSaved(false); }} className="rounded-lg p-2 text-error hover:bg-error-soft"><Trash2 className="size-4" /></button></div>)}
      {contacts.length < 3 && <div className="grid items-start gap-2 sm:grid-cols-[1fr_1fr_1.2fr_auto]"><Input aria-label="Contact name" placeholder="Name" value={contact.name} maxLength={80} onChange={e => setContact({ ...contact, name: e.target.value })} /><Input aria-label="Contact role" placeholder="Role" value={contact.role} maxLength={80} onChange={e => setContact({ ...contact, role: e.target.value })} /><Input aria-label="Contact phone" placeholder="Phone / WhatsApp" type="tel" value={contact.phone} onChange={e => setContact({ ...contact, phone: e.target.value })} /><Button variant="outline" type="button" disabled={!contact.name.trim() || !contact.phone.trim()} leadingIcon={<Plus className="size-4" />} onClick={addContact}>Add</Button></div>}
    </section>
    <Textarea label="If it goes wrong" placeholder="The backup plan, where to find things, and what to do first." maxLength={2000} value={plan} onChange={e => setPlan(e.target.value)} rows={3} />
    <div className="flex flex-wrap items-center gap-3"><Button size="sm" type="submit">Save post</Button>{saved && <p role="status" className="text-xs text-success">Post saved</p>}<p className="text-xs text-text-tertiary">Only the post name is required.</p></div>
    {error && <p role="alert" className="text-sm text-error">{error}</p>}
  </fieldset></form>;
}
