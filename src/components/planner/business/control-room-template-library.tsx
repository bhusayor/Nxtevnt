"use client";

import { useState, type FormEvent } from "react";
import { ArrowRight, ChevronDown, FileStack, Pencil, Plus, SlidersHorizontal, Trash2 } from "@/components/ui/icons";
import { ActionMenu } from "@/components/ui/action-menu";
import { Button } from "@/components/ui/button";
import { DeleteConfirmation } from "@/components/ui/delete-confirmation";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Select } from "@/components/ui/select";
import { updatePlannerEvent, usePlannerEvents } from "@/lib/planner-events";
import { Textarea } from "@/components/ui/textarea";
import { applyControlTemplate, createControlTemplate, deleteControlTemplate, updateControlTemplate, useControlTemplates, type ControlRoomTemplate, type ControlTemplatePost } from "@/lib/control-room-templates";
import { ServiceDialog } from "../guest-services/service-ui";
import { TemplateOriginBadge } from "./template-origin-badge";
import { businessPanel } from "./business-ui";

type TemplateAction = "open" | "rename" | "edit" | "delete";

export function ControlRoomTemplateLibrary({ creating = false, onCreateClose }: { creating?: boolean; onCreateClose?: () => void }) {
  const events = usePlannerEvents();
  const [using,setUsing] = useState<ControlRoomTemplate>();
  const [eventId,setEventId] = useState("");
  const templates = useControlTemplates();
  const [dialog, setDialog] = useState<{ action: TemplateAction; template: ControlRoomTemplate }>();
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  function open(action: TemplateAction, template: ControlRoomTemplate) {
    setError("");
    setNotice("");
    setDialog({ action, template });
  }

  return <section aria-label="Control room templates" className="space-y-4">
    {notice && <p role="status" className="text-sm text-success">{notice}</p>}
    {templates.length ? <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
      {templates.map(template => <article key={template.id} className={`${businessPanel} flex flex-col gap-3 p-5`}>
        <div className="flex items-start justify-between gap-2">
          <span className="grid size-10 place-items-center rounded-xl bg-[#edf3e8] text-brand-primary"><FileStack aria-hidden="true" className="size-5" /></span>
          <ActionMenu label={`Actions for ${template.name}`} items={[
            { label: "Rename", icon: <Pencil />, onSelect: () => open("rename", template) },
            { label: "Edit template", icon: <SlidersHorizontal />, onSelect: () => open("edit", template) },
            { label: "Delete", icon: <Trash2 />, destructive: true, onSelect: () => open("delete", template) },
          ]} />
        </div>
        <div>
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1.5"><h2 className="break-words text-base font-semibold">{template.name}</h2><TemplateOriginBadge custom /></div>
          <p className="mt-1 text-sm text-text-secondary">{template.posts.length} {template.posts.length === 1 ? "post" : "posts"}</p>
        </div>
        <div className="mt-auto flex items-center justify-between gap-2 border-t border-border-subtle pt-4"><Button type="button" size="sm" variant="outline" aria-label={`Preview ${template.name}`} onClick={() => open("open", template)}>Preview</Button><Button size="sm" variant="ghost" className="ml-auto px-1.5 text-brand-primary" trailingIcon={<ArrowRight className="size-4" />} onClick={()=>{setUsing(template);setEventId("");setError("");}}>Use in event</Button></div>
      </article>)}
    </div> : <div className={`${businessPanel} flex gap-4 p-6`}>
      <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-[#edf3e8] text-brand-primary"><FileStack aria-hidden="true" className="size-5" /></span>
      <div><h2 className="font-semibold">No Control room templates yet</h2><p className="mt-1 text-sm text-text-secondary">Create a template here, or save the posts from an event’s Control room.</p></div>
    </div>}

    {dialog?.action === "open" && <ServiceDialog title={dialog.template.name} description="Posts and backup plans" onClose={() => setDialog(undefined)}
      footer={<div className="flex justify-end gap-2">
        <Button type="button" variant="outline" onClick={() => setDialog(undefined)}>Close</Button>
        <Button type="button" leadingIcon={<Pencil className="size-4" />} onClick={() => open("edit", dialog.template)}>Edit template</Button>
      </div>}>
      <div className="space-y-3">{dialog.template.posts.map((post,index)=><details key={index} open={index===0} className="group rounded-xl border border-border-subtle"><summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-3 p-4 [&::-webkit-details-marker]:hidden"><span><span className="block text-base font-semibold">{post.title}</span><span className="mt-1 block text-sm text-text-secondary">{post.shown===false?"Hidden":"Shown"}{post.pinned?" · Pinned":""}</span></span><ChevronDown className="size-5 transition-transform group-open:rotate-180" /></summary><div className="space-y-3 border-t border-border-subtle p-4">{post.detail && <div><h3 className="text-sm text-text-tertiary">Details</h3><p className="mt-1 whitespace-pre-wrap text-sm leading-6">{post.detail}</p></div>}<div><h3 className="text-sm text-text-tertiary">Backup plan</h3><p className="mt-1 whitespace-pre-wrap text-sm leading-6">{post.plan || "No backup plan added."}</p></div></div></details>)}</div>
    </ServiceDialog>}

    {(dialog?.action === "edit" || dialog?.action === "rename") && <ControlTemplateForm key={`${dialog.action}:${dialog.template.id}`} template={dialog.template} editingPosts={dialog.action === "edit"}
      onClose={() => setDialog(undefined)} onSaved={() => {
        setNotice(dialog.action === "rename" ? "Template renamed." : "Template updated.");
        setDialog(undefined);
      }} />}

    {creating && <ControlTemplateForm editingPosts onClose={()=>onCreateClose?.()} onSaved={()=>{setNotice("Template created.");onCreateClose?.();}} />}
    {using && <ServiceDialog title="Use Control room template" description={using.name} onClose={()=>setUsing(undefined)} footer={<div className="flex justify-end gap-2"><Button variant="outline" onClick={()=>setUsing(undefined)}>Cancel</Button><Button disabled={!eventId} onClick={()=>{try{updatePlannerEvent(eventId,event=>applyControlTemplate(event,using));setNotice("Template posts added to the event.");setUsing(undefined);}catch(problem){setError(problem instanceof Error?problem.message:"Couldn’t add posts.");}}}>Add posts</Button></div>}><Select label="Premium event" placeholder="Choose an event" value={eventId||undefined} onValueChange={setEventId} options={events.filter(e=>e.tier==="premium"&&!e.cancelledAt&&e.stage!=="prospect").map(e=>({value:e.id,label:e.name}))} /><p className="mt-3 text-sm text-text-secondary">Adds new posts without changing the crew or existing reports.</p>{error&&<p role="alert" className="mt-3 text-sm text-error">{error}</p>}</ServiceDialog>}

    <DeleteConfirmation open={dialog?.action === "delete"} onOpenChange={open => { if (!open) setDialog(undefined); }} title="Delete template?"
      description={dialog?.action === "delete" ? `“${dialog.template.name}” will be removed from Templates.` : ""}
      error={error} onConfirm={() => {
        if (dialog?.action !== "delete") return false;
        try { deleteControlTemplate(dialog.template.id); setNotice("Template deleted."); return true; }
        catch { setError("Couldn’t delete the template. Please try again."); return false; }
      }} />
  </section>;
}

function ControlTemplateForm({ template, editingPosts, onClose, onSaved }: {
  template?: ControlRoomTemplate;
  editingPosts: boolean;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [name, setName] = useState(template?.name ?? "");
  const [posts, setPosts] = useState(() => (template?.posts ?? [{ title: "", detail: "", plan: "", shown: true }]).map((post, index) => ({ id: String(index), post })));
  const [error, setError] = useState("");
  function updatePost(id: string, patch: Partial<ControlTemplatePost>) {
    setPosts(current => current.map(entry => entry.id === id ? { ...entry, post: { ...entry.post, ...patch } } : entry));
  }
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    try { if(template) updateControlTemplate(template, name, editingPosts ? posts.map(entry => entry.post) : undefined); else createControlTemplate(name,posts.map(entry=>entry.post)); onSaved(); }
    catch (problem) { setError(problem instanceof Error ? problem.message : "Couldn’t save the template."); }
  }
  return <ServiceDialog title={!template ? "New Control room template" : editingPosts ? "Edit Control room template" : "Rename template"} wide={editingPosts} onClose={onClose}
    footer={<div className="flex justify-end gap-2">
      <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
      <Button type="submit" form="control-room-template-form">{!template ? "Save template" : editingPosts ? "Save changes" : "Rename"}</Button>
    </div>}>
    <form id="control-room-template-form" onSubmit={submit} className="space-y-4">
      <Input label="Template name" required maxLength={80} value={name} onChange={event => setName(event.target.value)} />
      {editingPosts && <section aria-label="Template posts" className="space-y-3">
        {posts.map(({ id, post }, index) => <fieldset key={id} className="space-y-3 rounded-xl border border-border-subtle p-4">
          <legend className="px-1 text-sm font-semibold text-text-secondary">Post {index + 1}</legend>
          <Input label="Post name" aria-label={`Post ${index + 1} name`} required maxLength={100} value={post.title} onChange={event => updatePost(id, { title: event.target.value })} />
          <Textarea label="Backup plan" aria-label={`Post ${index + 1} backup plan`} maxLength={2_000} rows={3} value={post.plan ?? post.detail} onChange={event => updatePost(id, { plan: event.target.value })} />
          <Switch label="Show on crew board" checked={post.shown !== false} onCheckedChange={shown => updatePost(id, { shown })} />
          <button type="button" disabled={posts.length < 2} className="min-h-9 text-sm font-semibold text-error hover:underline disabled:opacity-40" onClick={() => setPosts(current => current.filter(entry => entry.id !== id))}>Remove post</button>
        </fieldset>)}
        <Button type="button" size="sm" variant="outline" leadingIcon={<Plus className="size-4" />} onClick={() => setPosts(current => [...current, { id: crypto.randomUUID(), post: { title: "", detail: "", shown: true } }])}>Add post</Button>
      </section>}
      {error && <p role="alert" className="text-sm text-error">{error}</p>}
    </form>
  </ServiceDialog>;
}
