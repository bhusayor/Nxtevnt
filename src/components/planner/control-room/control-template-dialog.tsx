"use client";
import { useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { applyControlTemplate, saveControlTemplate, useControlTemplates } from "@/lib/control-room-templates";
import type { PlannerEvent } from "@/lib/planner-events";
import type { ServiceSave } from "../guest-services/service-option-dialog";
import { ServiceDialog } from "../guest-services/service-ui";
export function ControlTemplateDialog({ event, mode, save, onClose }: { event: PlannerEvent; mode: "save" | "load"; save: ServiceSave; onClose: () => void }) {
  const [name, setName] = useState(""), [error, setError] = useState("");
  const templates = useControlTemplates();
  return <ServiceDialog title={mode === "save" ? "Save as template" : "Load a template"} description={mode === "save" ? "Keep the post names, visibility and backup plans. People, contacts and live reports stay with this event." : "Add missing posts to this event. Existing posts and reports stay as they are."} onClose={onClose}>
    {mode === "save" ? <form className="space-y-4" onSubmit={e => { e.preventDefault(); try { saveControlTemplate(event, name); onClose(); } catch (problem) { setError(problem instanceof Error ? problem.message : "Could not save template."); } }}><Input label="Template name" required maxLength={80} value={name} onChange={e => setName(e.target.value)} placeholder="e.g. Wedding day essentials" /><Button type="submit">Save template</Button></form> : <div className="space-y-3">{templates.length ? templates.map(template => <div key={template.id} className="flex items-center justify-between gap-3 rounded-xl border border-border-subtle p-4"><div><h4 className="text-sm font-semibold">{template.name}</h4><p className="mt-1 text-xs text-text-tertiary">{template.posts.length} posts</p></div><Button size="sm" variant="outline" onClick={() => { if (save(current => applyControlTemplate(current, template))) onClose(); else setError("Could not load this template."); }}>Load</Button></div>) : <p className="rounded-xl bg-background-subtle p-5 text-sm leading-6 text-text-secondary">No saved templates yet. Set up your posts, then save the layout to use at another event.</p>}</div>}
    <Link href="/planner/templates?tab=control-room" className="mt-4 inline-flex text-sm font-semibold text-brand-primary hover:underline">Manage Control room templates</Link>
    {error && <p role="alert" className="mt-3 text-sm text-error">{error}</p>}
  </ServiceDialog>;
}
