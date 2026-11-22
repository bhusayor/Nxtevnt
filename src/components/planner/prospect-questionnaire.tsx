"use client";

import { useState } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { ClipboardList, Copy, Pencil, X } from "@/components/ui/icons";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";
import { QuestionAnswerField } from "./question-answer-field";
import { starterTemplates, useQuestionnaireTemplates, questionRequiresAnswer, answerIsPresent, displayAnswer } from "@/lib/questionnaires";
import { attachProspectQuestionnaire } from "@/lib/planner-enquiry";
import { updatePlannerEvent, type PlannerEvent, type QuestionnaireSection, type SentQuestionnaire } from "@/lib/planner-events";

export function QuestionnaireAnswerFields({ sections, answers, onChange }: { sections: QuestionnaireSection[]; answers: Record<string, string>; onChange: (id: string, value: string) => void }) {
  return <div className="space-y-6">{sections.map(section => <section key={section.id} className="space-y-4"><h3 className="border-b border-border-subtle pb-2 text-sm font-semibold">{section.title}</h3>{section.questions.map(question => question.type === "divider" ? <p key={question.id} className="text-xs font-semibold text-text-secondary">{question.label}</p> : <div key={question.id}><p className="mb-2 text-xs font-medium">{question.label}{questionRequiresAnswer(question) && <span className="ml-1 text-error">*</span>}</p><QuestionAnswerField disabled={false} question={question} value={answers[question.id] || ""} onChange={value => onChange(question.id, value)} /></div>)}</section>)}</div>;
}
function PlannerQuestionnaireEditor({ event, questionnaire, onClose }: { event: PlannerEvent; questionnaire: SentQuestionnaire; onClose: () => void }) {
  const [answers, setAnswers] = useState({ ...questionnaire.answers }), [error, setError] = useState("");
  function save(complete: boolean) {
    try {
      if (complete && questionnaire.sections.flatMap(section => section.questions).some(question => questionRequiresAnswer(question) && !answerIsPresent(answers[question.id]))) throw Error("Complete the required questions or save your progress.");
      updatePlannerEvent(event.id, current => ({ ...current, questionnaires: current.questionnaires!.map(item => item.id === questionnaire.id ? { ...item, answers, status: complete || item.status === "submitted" ? "submitted" : "in-progress", updatedAt: new Date().toISOString() } : item) })); onClose();
    } catch (problem) { setError(problem instanceof Error ? problem.message : "Answers could not be saved."); }
  }
  return <Dialog.Root open onOpenChange={open => { if (!open) onClose(); }}><Dialog.Portal><Dialog.Overlay className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm" /><Dialog.Content className="fixed left-1/2 top-1/2 z-50 flex max-h-[90dvh] w-[calc(100vw-2rem)] max-w-2xl -translate-x-1/2 -translate-y-1/2 flex-col overflow-hidden rounded-2xl bg-white"><header className="flex justify-between gap-3 border-b border-border-subtle p-5"><div><Dialog.Title className="font-semibold">{questionnaire.title}</Dialog.Title><Dialog.Description className="mt-1 text-xs text-text-secondary">Planner’s copy · Answers are private to you.</Dialog.Description></div><Dialog.Close asChild><button aria-label="Close questionnaire" className="flex size-8 items-center justify-center"><X className="size-4" /></button></Dialog.Close></header><div className="min-h-0 overflow-y-auto p-5"><QuestionnaireAnswerFields sections={questionnaire.sections} answers={answers} onChange={(id, value) => setAnswers(current => ({ ...current, [id]: value }))} />{error && <p role="alert" className="mt-4 text-sm text-error">{error}</p>}</div><footer className="flex justify-end gap-2 border-t border-border-subtle p-4"><Button variant="outline" onClick={() => save(false)}>Save progress</Button><Button onClick={() => save(true)}>Save completed answers</Button></footer></Dialog.Content></Dialog.Portal></Dialog.Root>;
}
export function ProspectQuestionnaire({ event }: { event: PlannerEvent }) {
  const custom = useQuestionnaireTemplates(), templates = [...starterTemplates, ...custom];
  const [templateId, setTemplateId] = useState(templates[0]?.id || "");
  const [editing, setEditing] = useState(false), [notice, setNotice] = useState("");
  const questionnaire = event.questionnaires?.[0];
  const closed = Boolean(event.prospect?.closedAt);
  async function share() {
    try {
      const request = questionnaire || attachProspectQuestionnaire(event.id, templates.find(template => template.id === templateId)!);
      if (request.status === "submitted") throw Error("This response link is closed. Only you can view or edit the answers.");
      await navigator.clipboard.writeText(`${window.location.origin}/enquiry/response/${request.responseToken}`); setNotice("Private response link copied. It closes once answers are sent.");
    } catch (problem) { setNotice(problem instanceof Error ? problem.message : "The link could not be copied."); }
  }
  return <section className="rounded-2xl border border-border-subtle bg-white p-5"><div className="flex items-center gap-2"><ClipboardList className="size-5 text-[#8b7ca2]" /><h2 className="text-base font-semibold">Questionnaire</h2><span className="ml-auto text-xs text-text-tertiary">One included</span></div><p className="mt-3 text-sm text-text-secondary">{questionnaire ? questionnaire.title : "Learn a little more about their plans."}</p>{questionnaire ? <p className="mt-2 text-xs font-medium text-brand-primary">{questionnaire.status === "submitted" ? "Answers received · Response link closed" : "Awaiting answers"}</p> : <div className="mt-4"><Select ariaLabel="Choose prospect questionnaire" value={templateId} onValueChange={setTemplateId} options={templates.map(template => ({ value: template.id, label: template.title }))} /></div>}<div className="mt-4 flex flex-wrap gap-2"><Button type="button" size="sm" variant="outline" disabled={closed || questionnaire?.status === "submitted"} leadingIcon={<Copy className="size-3.5" />} onClick={() => void share()}>Share by link</Button><Button type="button" size="sm" variant="ghost" disabled={closed} leadingIcon={<Pencil className="size-3.5" />} onClick={() => { try { if (!questionnaire) attachProspectQuestionnaire(event.id, templates.find(template => template.id === templateId)!); setEditing(true); } catch (problem) { setNotice(problem instanceof Error ? problem.message : "This questionnaire could not be opened."); } }}>{questionnaire?.status === "submitted" ? "View / edit answers" : "Fill it in myself"}</Button></div>{notice && <p role="status" className="mt-3 text-xs leading-5 text-text-secondary">{notice}</p>}{questionnaire?.status === "submitted" && <details className="mt-4 rounded-xl bg-[#f7f9f7] p-3"><summary className="cursor-pointer text-xs font-semibold text-brand-primary">Your private answers</summary><dl className="mt-3 space-y-3">{questionnaire.sections.flatMap(section => section.questions).filter(question => question.type !== "divider").map(question => <div key={question.id}><dt className="text-xs text-text-tertiary">{question.label}</dt><dd className="mt-1 whitespace-pre-wrap text-sm">{displayAnswer(questionnaire.answers[question.id])}</dd></div>)}</dl></details>}{editing && questionnaire && <PlannerQuestionnaireEditor event={event} questionnaire={questionnaire} onClose={() => setEditing(false)} />}</section>;
}
