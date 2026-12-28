"use client";

import { useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, ArrowRight, Clock3, ClipboardCheck, FileStack, Pencil, Plus, Trash2, Wallet } from "@/components/ui/icons";
import { ActionMenu } from "@/components/ui/action-menu";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";
import { visibleEventTabs } from "@/lib/event-workspace-navigation";
import { usePlannerEvents, updatePlannerEvent, savePlannerQuestionnaireDraft, type EventTaskGroup, type EventItem } from "@/lib/planner-events";
import { budgetTemplates as builtInBudgets, milestoneTemplates as builtInMilestones, milestoneDueDate } from "@/lib/event-setup-templates";
import { useBudgetStore, budgetContext, importBudgetData } from "@/lib/planner-budget";
import { planBudgetTemplate } from "@/lib/budget-template-plan";
import { deleteBudgetTemplate, useBudgetTemplates } from "@/lib/planner-budget-templates";
import { deleteMilestoneTemplate, useMilestoneTemplates } from "@/lib/planner-task-templates";
import { deleteAgendaTemplate, useAgendaTemplates, applyAgendaTemplate } from "@/lib/agenda-templates";
import { deleteQuestionnaireTemplate, questionCount, starterTemplates, useQuestionnaireTemplates, type QuestionnaireTemplate } from "@/lib/questionnaires";
import { DeleteConfirmation } from "@/components/ui/delete-confirmation";
import { QuestionnaireBuilder } from "../questionnaire-builder";
import { ServiceDialog } from "../guest-services/service-ui";
import { BusinessHeader, BusinessTabs, businessPanel } from "./business-ui";
import { ControlRoomTemplateLibrary } from "./control-room-template-library";
import { TemplatePreview, agendaTrackNames, type LibraryTemplate } from "./template-preview";
import { TemplateOriginBadge } from "./template-origin-badge";
import { TemplateCreateDialog } from "./template-create-dialog";
import { cn } from "@/lib/utils/cn";

const tabs = [{ value:"agenda", label:"Agenda & timelines" },{ value:"milestones", label:"Milestone templates" },{ value:"budgets", label:"Budget templates" },{ value:"questionnaires", label:"Questionnaire templates" },{ value:"control-room", label:"Control room" }] as const;
type Tab = typeof tabs[number]["value"];
const titles = { agenda:"timeline", milestones:"milestone", budgets:"budget", questionnaires:"questionnaire", "control-room":"Control room" };
export function BusinessTemplates({ embedded = false }: { embedded?: boolean }) {
  const search = useSearchParams(), customQuestions = useQuestionnaireTemplates(), milestones = useMilestoneTemplates(), agenda = useAgendaTemplates(), events = usePlannerEvents(), budgetTemplates = useBudgetTemplates(), budgetStore = useBudgetStore();
  const selection = search.get(embedded ? "template" : "tab");
  const [tab,setTab] = useState<Tab>(tabs.some(t=>t.value===selection) ? selection as Tab : "agenda");
  const [selected,setSelected] = useState<LibraryTemplate | null>(null), [intent,setIntent] = useState<"preview" | "use">("preview");
  const [creating,setCreating] = useState(false), [building,setBuilding] = useState<{initial?:QuestionnaireTemplate; original?:QuestionnaireTemplate} | null>(null);
  const [editing,setEditing] = useState<{template:Exclude<LibraryTemplate,{kind:"questionnaires"}>; custom:boolean} | null>(null);
  const [eventId,setEventId] = useState(""), [error,setError] = useState(""), [notice,setNotice] = useState(""), [deleting,setDeleting] = useState<LibraryTemplate | null>(null);
  const questions = [...starterTemplates,...customQuestions];
  const cards: LibraryTemplate[] = tab === "agenda" ? agenda.map(value=>({kind:"agenda",value})) : tab === "budgets" ? budgetTemplates.map(value=>({kind:"budgets",value})) : tab === "milestones" ? milestones.map(value=>({kind:"milestones",value})) : questions.map(value=>({kind:"questionnaires",value}));
  function open(template:LibraryTemplate, mode:"preview" | "use") { setSelected(template); setIntent(mode); setEventId(""); setError(""); }
  function changeTab(next:string) { setTab(next as Tab); setSelected(null); setError(""); setNotice(""); const url = new URL(window.location.href); url.searchParams.set(embedded ? "template" : "tab", next); window.history.replaceState(null,"",url); }
  function addTemplate() { setError(""); if (tab === "questionnaires") setBuilding({}); else setCreating(true); }
  function apply() {
    if (!selected || !eventId) return;
    const target = events.find(e=>e.id===eventId);
    if (!target || target.cancelledAt || target.stage === "prospect") { setError("Choose an active event."); return; }
    try {
      if (selected.kind === "agenda") updatePlannerEvent(eventId,current=>({ ...applyAgendaTemplate(current,selected.value,new Date().toISOString()), visibleTabs:[...new Set([...visibleEventTabs(current.visibleTabs),"agenda" as const])] }));
      else if (selected.kind === "milestones") updatePlannerEvent(eventId,current=>{
        const groups:EventTaskGroup[] = selected.value.milestones.map(group=>({ id:crypto.randomUUID(), title:group.title, description:group.description, dueDate:group.daysBefore===undefined ? undefined : milestoneDueDate(current.date,group.daysBefore) }));
        const tasks:EventItem[] = selected.value.milestones.flatMap((group,index)=>group.tasks.map(task=>({ id:crypto.randomUUID(), title:task.title, detail:task.detail, groupId:groups[index].id, dueDate:task.daysBefore===undefined ? undefined : milestoneDueDate(current.date,task.daysBefore), status:"todo", done:false, priority:task.priority ?? "medium", clientVisible:task.clientVisible ?? false })));
        return { ...current, taskGroups:[...(current.taskGroups ?? []),...groups], sections:{...current.sections,tasks:[...current.sections.tasks,...tasks]} };
      });
      else if (selected.kind === "budgets") {
        const currency = target.currency || "NGN", context = budgetContext(events,budgetStore,eventId,currency);
        const plan = planBudgetTemplate(selected.value,[...new Set(selected.value.items.map(item=>item.group))],eventId,currency,Number(target.guestCount)||selected.value.baselineGuests,currency==="NGN",context.groups,context.items);
        if (!plan.items.length) throw Error("These items are already in this event’s budget.");
        importBudgetData(plan.groups,plan.items);
      } else savePlannerQuestionnaireDraft(eventId,{ id:crypto.randomUUID(), templateId:selected.value.id, title:selected.value.title, category:selected.value.category, sections:structuredClone(selected.value.sections), answers:{}, status:"draft", sentAt:"", savedAt:new Date().toISOString() });
      setNotice(`Template added to ${target.name}${selected.kind==="questionnaires" ? " as a draft" : ""}.`); setSelected(null); setError("");
    } catch(problem) { setError(problem instanceof Error ? problem.message : "Couldn’t add the template. Try again."); }
  }
  const action = <Button size="sm" leadingIcon={<Plus className="size-4" />} onClick={addTemplate}>New {titles[tab]} template</Button>;
  return <div className="mx-auto min-w-0 max-w-6xl space-y-5">
    {!embedded && <Link href="/planner/settings?tab=templates" className="inline-flex min-h-9 items-center gap-1.5 text-sm font-semibold text-brand-primary"><ArrowLeft className="size-4" />Back to Settings</Link>}
    {embedded ? <header className="flex flex-wrap items-start justify-between gap-3"><div><h2 className="text-xl font-semibold">Templates</h2><p className="mt-1 text-sm text-text-secondary">Your reusable timelines, plans and client forms.</p></div>{action}</header> : <BusinessHeader title="Templates" description="Your reusable timelines, plans and client forms." action={action} />}
    <BusinessTabs level={embedded?2:1} value={tab} onChange={changeTab} items={[...tabs]} />
    {notice && <p role="status" className="text-sm text-brand-primary">{notice}</p>}
    {tab === "control-room" ? <ControlRoomTemplateLibrary creating={creating} onCreateClose={()=>setCreating(false)} /> : <div className="grid auto-rows-fr gap-4 md:grid-cols-2 xl:grid-cols-3">{cards.map(template=>{
      const value = template.value, name = template.kind==="questionnaires" ? template.value.title : template.value.name;
      const custom = template.kind==="questionnaires" ? template.value.custom : template.kind==="agenda" ? template.value.custom : template.kind==="budgets" ? !builtInBudgets.some(t=>t.id===value.id) : !builtInMilestones.some(t=>t.id===value.id);
      const description = template.kind==="questionnaires" ? `${template.value.category} · ${questionCount(template.value)} questions` : template.value.description;
      const summary = template.kind==="agenda" ? `${template.value.rows.length} ${template.value.rows.length===1?"activity":"activities"} · ${agendaTrackNames[template.value.track]}` : template.kind==="budgets" ? `${template.value.items.length} ${template.value.items.length===1?"item":"items"} · ${template.value.baselineGuests} guests` : template.kind==="milestones" ? `${template.value.milestones.length} ${template.value.milestones.length===1?"milestone":"milestones"} · ${template.value.milestones.reduce((sum,g)=>sum+g.tasks.length,0)} tasks` : `${template.value.sections.length} sections`;
      const Icon = template.kind==="agenda" ? Clock3 : template.kind==="milestones" ? ClipboardCheck : template.kind==="budgets" ? Wallet : FileStack;
      return <article key={value.id} className={cn(businessPanel,"flex min-w-0 flex-col p-5")} aria-label={name}>
        <div className="flex items-center justify-between gap-2"><span className="grid size-10 shrink-0 place-items-center rounded-xl bg-[#edf3e8] text-brand-primary"><Icon className="size-5" /></span><ActionMenu label={`Actions for ${name}`} items={[{label:custom ? "Edit template" : "Edit a copy",icon:<Pencil />,onSelect:()=>{setError(""); if(template.kind === "questionnaires") setBuilding({initial:custom ? template.value : {...template.value,title:`${name} copy`},original:custom ? template.value : undefined}); else setEditing({template,custom:Boolean(custom)});}},...(custom?[{label:"Delete template",icon:<Trash2 />,destructive:true,onSelect:()=>{setError("");setDeleting(template);}}]:[])]} /></div>
        <div className="mt-4 flex flex-wrap items-center gap-x-2 gap-y-1.5"><h3 className="min-w-0 break-words text-base font-semibold">{name}</h3><TemplateOriginBadge custom={Boolean(custom)} /></div>{description && <p className="mt-2 text-sm leading-6 text-text-secondary">{description}</p>}<p className="mb-5 mt-3 text-sm text-text-tertiary">{summary}</p>
        <footer className="mt-auto flex items-center justify-between gap-2 border-t border-border-subtle pt-4"><Button size="sm" variant="outline" aria-label={`Preview ${name}`} onClick={()=>open(template,"preview")}>Preview</Button><Button size="sm" variant="ghost" className="ml-auto px-1.5 text-brand-primary" trailingIcon={<ArrowRight className="size-4" />} aria-label={`Use ${name} in event`} onClick={()=>open(template,"use")}>Use in event</Button></footer>
      </article>;
    })}</div>}
    {selected && <ServiceDialog wide title={intent==="use" ? "Use template in an event" : selected.kind==="questionnaires" ? selected.value.title : selected.value.name} description={intent==="use" ? selected.kind==="questionnaires" ? selected.value.title : selected.value.name : selected.kind==="questionnaires" ? selected.value.category : selected.value.description} onClose={()=>setSelected(null)} footer={<div className="flex flex-wrap justify-end gap-2"><Button variant="outline" onClick={()=>setSelected(null)}>Close</Button>{intent==="preview" ? <Button onClick={()=>{setIntent("use");setError("");}} trailingIcon={<ArrowRight className="size-4" />}>Use in event</Button> : <Button disabled={!eventId} onClick={apply}>{selected.kind==="questionnaires" ? "Add questionnaire draft" : "Add to event"}</Button>}</div>}>
      {intent==="preview" ? <TemplatePreview template={selected} /> : <div className="space-y-4"><Select label="Event" value={eventId || undefined} onValueChange={setEventId} placeholder="Choose an event" options={events.filter(e=>e.stage!=="prospect"&&!e.cancelledAt).map(e=>({value:e.id,label:e.name}))} /><p className="text-sm leading-6 text-text-secondary">{selected.kind==="questionnaires" ? "Adds an unsent draft. Review and send it from Notes & Decisions." : selected.kind==="budgets" ? "Adds missing budget items. Existing items and payments stay unchanged. Estimates apply in NGN; other currencies start at zero." : "Adds a copy alongside the event’s existing plan."}</p><details className="group rounded-xl border border-border-subtle"><summary className="min-h-11 cursor-pointer px-4 py-3 text-sm font-semibold text-brand-primary">Review template details</summary><div className="border-t border-border-subtle p-3"><TemplatePreview template={selected} /></div></details></div>}
      {error && <p role="alert" className="mt-4 text-sm text-error">{error}</p>}
    </ServiceDialog>}
    {creating && tab!=="control-room" && tab!=="questionnaires" && <TemplateCreateDialog kind={tab} onClose={()=>setCreating(false)} onSaved={name=>{setCreating(false);setNotice(`“${name}” saved to your templates.`);}} />}
    {editing && <TemplateCreateDialog kind={editing.template.kind} initial={editing.template} editing={editing.custom} onClose={()=>setEditing(null)} onSaved={name=>{setEditing(null);setNotice(`“${name}” ${editing.custom ? "updated" : "saved to your templates"}.`);}} />}
    {building && <ServiceDialog wide title={building.original?"Edit questionnaire template":building.initial?"Edit a template copy":"New questionnaire template"} onClose={()=>setBuilding(null)}><QuestionnaireBuilder key={building.initial?.id || "new"} mode="template" initialTemplate={building.initial} editingTemplate={building.original} onTemplateSaved={template=>{setBuilding(null);setNotice(`“${template.title}” ${building.original ? "updated" : "saved to your templates"}.`);}} /></ServiceDialog>}
    <DeleteConfirmation open={Boolean(deleting)} onOpenChange={open=>{if(!open)setDeleting(null);}} title="Delete template?" description={deleting ? `“${deleting.kind === "questionnaires" ? deleting.value.title : deleting.value.name}” will be removed from Templates. Copies already added to events stay unchanged.` : ""} error={error} onConfirm={()=>{try{if (!deleting) return false; if (deleting.kind === "agenda") deleteAgendaTemplate(deleting.value.id); else if (deleting.kind === "budgets") deleteBudgetTemplate(deleting.value.id); else if (deleting.kind === "milestones") deleteMilestoneTemplate(deleting.value.id); else deleteQuestionnaireTemplate(deleting.value.id);setDeleting(null);setNotice("Template deleted.");setError("");return true;}catch{setError("Couldn’t delete this template.");return false;}}} />
  </div>;
}
