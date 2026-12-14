"use client";

import { useState, type FormEvent } from "react";
import { FileStack, Pencil, Plus, SlidersHorizontal, Trash2 } from "@/components/ui/icons";
import { ActionMenu } from "@/components/ui/action-menu";
import { Button } from "@/components/ui/button";
import { DeleteConfirmation } from "@/components/ui/delete-confirmation";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { deleteControlTemplate, updateControlTemplate, useControlTemplates, type ControlRoomTemplate, type ControlTemplatePost } from "@/lib/control-room-templates";
import { ServiceDialog } from "../guest-services/service-ui";
import { businessPanel } from "./business-ui";

type TemplateAction = "open" | "rename" | "edit" | "delete";

export function ControlRoomTemplateLibrary() {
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
          <h2 className="break-words text-base font-semibold">{template.name}</h2>
          <p className="mt-1 text-xs text-text-secondary">{template.posts.length} {template.posts.length === 1 ? "post" : "posts"}</p>
        </div>
        <Button type="button" size="sm" variant="outline" className="mt-auto self-start" aria-label={`Open ${template.name}`} onClick={() => open("open", template)}>Open</Button>
      </article>)}
    </div> : <div className={`${businessPanel} flex gap-4 p-6`}>
      <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-[#edf3e8] text-brand-primary"><FileStack aria-hidden="true" className="size-5" /></span>
      <div><h2 className="font-semibold">No Control room templates yet</h2><p className="mt-1 text-sm text-text-secondary">Use Save as template in an event’s Control room to add one here.</p></div>
    </div>}

    {dialog?.action === "open" && <ServiceDialog title={dialog.template.name} description="Posts and backup plans" onClose={() => setDialog(undefined)}
      footer={<div className="flex justify-end gap-2">
        <Button type="button" variant="outline" onClick={() => setDialog(undefined)}>Close</Button>
        <Button type="button" leadingIcon={<Pencil className="size-4" />} onClick={() => open("edit", dialog.template)}>Edit template</Button>
      </div>}>
      <ul className="divide-y divide-border-subtle overflow-hidden rounded-xl border border-border-subtle">
        {dialog.template.posts.map((post, index) => <li key={index} className="space-y-2 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2"><h3 className="break-words text-sm font-semibold">{post.title}</h3><span className="rounded-full bg-background-subtle px-2 py-1 text-xs text-text-secondary">{post.shown === false ? "Hidden" : "Shown"}</span></div>
          {(post.plan ?? post.detail) && <p className="whitespace-pre-wrap break-words text-sm leading-6 text-text-secondary">{post.plan ?? post.detail}</p>}
        </li>)}
      </ul>
    </ServiceDialog>}

    {(dialog?.action === "edit" || dialog?.action === "rename") && <ControlTemplateForm key={`${dialog.action}:${dialog.template.id}`} template={dialog.template} editingPosts={dialog.action === "edit"}
      onClose={() => setDialog(undefined)} onSaved={() => {
        setNotice(dialog.action === "rename" ? "Template renamed." : "Template updated.");
        setDialog(undefined);
      }} />}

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
  template: ControlRoomTemplate;
  editingPosts: boolean;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [name, setName] = useState(template.name);
  const [posts, setPosts] = useState(() => template.posts.map((post, index) => ({ id: String(index), post })));
  const [error, setError] = useState("");
  function updatePost(id: string, patch: Partial<ControlTemplatePost>) {
    setPosts(current => current.map(entry => entry.id === id ? { ...entry, post: { ...entry.post, ...patch } } : entry));
  }
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    try { updateControlTemplate(template, name, editingPosts ? posts.map(entry => entry.post) : undefined); onSaved(); }
    catch (problem) { setError(problem instanceof Error ? problem.message : "Couldn’t save the template."); }
  }
  return <ServiceDialog title={editingPosts ? "Edit Control room template" : "Rename template"} wide={editingPosts} onClose={onClose}
    footer={<div className="flex justify-end gap-2">
      <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
      <Button type="submit" form="control-room-template-form">{editingPosts ? "Save changes" : "Rename"}</Button>
    </div>}>
    <form id="control-room-template-form" onSubmit={submit} className="space-y-4">
      <Input label="Template name" required maxLength={80} value={name} onChange={event => setName(event.target.value)} />
      {editingPosts && <section aria-label="Template posts" className="space-y-3">
        {posts.map(({ id, post }, index) => <fieldset key={id} className="space-y-3 rounded-xl border border-border-subtle p-4">
          <legend className="px-1 text-xs font-semibold text-text-secondary">Post {index + 1}</legend>
          <Input label="Post name" aria-label={`Post ${index + 1} name`} required maxLength={100} value={post.title} onChange={event => updatePost(id, { title: event.target.value })} />
          <Textarea label="Backup plan" aria-label={`Post ${index + 1} backup plan`} maxLength={2_000} rows={3} value={post.plan ?? post.detail} onChange={event => updatePost(id, { plan: event.target.value })} />
          <Switch label="Show on crew board" checked={post.shown !== false} onCheckedChange={shown => updatePost(id, { shown })} />
          <button type="button" disabled={posts.length < 2} className="min-h-8 text-xs font-semibold text-error hover:underline disabled:opacity-40" onClick={() => setPosts(current => current.filter(entry => entry.id !== id))}>Remove post</button>
        </fieldset>)}
        <Button type="button" size="sm" variant="outline" leadingIcon={<Plus className="size-4" />} onClick={() => setPosts(current => [...current, { id: crypto.randomUUID(), post: { title: "", detail: "", shown: true } }])}>Add post</Button>
      </section>}
      {error && <p role="alert" className="text-sm text-error">{error}</p>}
    </form>
  </ServiceDialog>;
}
