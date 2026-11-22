"use client";

import { useSyncExternalStore } from "react";
import { getPlannerEvents, getPlannerEventById, updatePlannerEvent, type SentQuestionnaire } from "./planner-events";
import { emptyLeadDraft, saveProspect, type LeadDraft } from "./planner-prospects";
import { answerIsPresent, questionRequiresAnswer, type QuestionnaireTemplate } from "./questionnaires";

export type EnquiryConfig = { slug: string; questionnaire?: QuestionnaireTemplate };
export type EnquiryReceipt = { token: string; eventId: string; name: string; email: string; createAccount: boolean; claimed?: boolean };
const configKey = "nxtevnt.planner.enquiry-config.v1", receiptKey = "nxtevnt.enquiry-receipts.v1", changed = "nxtevnt:enquiry-change";
function read<T>(key: string, fallback: T): T { try { return JSON.parse(window.localStorage.getItem(key) || "null") ?? fallback; } catch { return fallback; } }
function subscribe(callback: () => void) { window.addEventListener(changed, callback); window.addEventListener("storage", callback); return () => { window.removeEventListener(changed, callback); window.removeEventListener("storage", callback); }; }
let raw: string | null | undefined, cached: EnquiryConfig | null = null;
function configSnapshot() {
  let value: string | null; try { value = window.localStorage.getItem(configKey); } catch { return null; }
  if (value !== raw) { raw = value; cached = read<EnquiryConfig | null>(configKey, null); }
  return cached;
}
export function useEnquiryConfig() { return useSyncExternalStore(subscribe, configSnapshot, () => null); }
export function saveEnquiryConfig(config: EnquiryConfig) { window.localStorage.setItem(configKey, JSON.stringify(config)); raw = undefined; window.dispatchEvent(new Event(changed)); }
export function enquiryUrl(slug: string) { return `${window.location.origin}/enquiry/${encodeURIComponent(slug)}`; }
export function attachProspectQuestionnaire(eventId: string, template: QuestionnaireTemplate) {
  let result: SentQuestionnaire | undefined;
  updatePlannerEvent(eventId, event => {
    if (event.questionnaires?.length) throw Error("A prospect can have one questionnaire. Open the one already attached.");
    if (event.prospect?.closedAt) throw Error("Reopen this lead before sharing a questionnaire.");
    result = { id: crypto.randomUUID(), responseToken: crypto.randomUUID(), prospectPrivate: true, templateId: template.id, title: template.title, category: template.category, sections: structuredClone(template.sections), answers: {}, status: "pending", sentAt: new Date().toISOString() };
    return { ...event, questionnaires: [result] };
  });
  if (!result) throw Error("This prospect no longer exists.");
  return result;
}
export function publicQuestionnaire(token: string) {
  const event = getPlannerEvents().find(event => event.questionnaires?.some(questionnaire => questionnaire.responseToken === token));
  const questionnaire = event?.questionnaires?.find(questionnaire => questionnaire.responseToken === token);
  if (!event || !questionnaire || event.prospect?.closedAt || questionnaire.status === "submitted") return null;
  // Public projections never return saved answers or client contact details.
  return { eventId: event.id, eventName: event.name, title: questionnaire.title, sections: questionnaire.sections };
}
export function submitPublicQuestionnaire(token: string, answers: Record<string, string>) {
  const view = publicQuestionnaire(token);
  if (!view) throw Error("This response link is closed.");
  const questions = view.sections.flatMap(section => section.questions).filter(question => question.type !== "divider");
  if (questions.some(question => questionRequiresAnswer(question) && !answerIsPresent(answers[question.id]))) throw Error("Please answer every required question before sending.");
  const clean = Object.fromEntries(questions.map(question => {
    const value = answers[question.id] || "", limit = question.type === "file" || question.type === "photo" ? 600000 : 10000;
    if (typeof value !== "string" || value.length > limit) throw Error("An answer is too long. Shorten it before sending.");
    return [question.id, value];
  }));
  updatePlannerEvent(view.eventId, event => ({ ...event, questionnaires: event.questionnaires!.map(questionnaire => questionnaire.responseToken === token ? { ...questionnaire, answers: clean, status: "submitted", updatedAt: new Date().toISOString() } : questionnaire) }));
}
export function getEnquiryReceipt(token: string) { return read<EnquiryReceipt[]>(receiptKey, []).find(receipt => receipt.token === token); }
export function submitEnquiry(draft: LeadDraft, config: EnquiryConfig, token: string, createAccount: boolean) {
  const existing = getEnquiryReceipt(token);
  if (existing) return existing;
  if (!draft.clientName.trim()) throw Error("Tell us your name.");
  if (!draft.email.trim() && !draft.phone.trim()) throw Error("Add an email or phone number so your planner can reply.");
  if (createAccount && !draft.email.trim()) throw Error("Add an email address to create your account.");
  const eventId = `enquiry-${token}`;
  const event = getPlannerEventById(eventId) || saveProspect({ ...emptyLeadDraft(), ...draft, name: draft.name.trim() || `${draft.clientName.trim()}’s enquiry`, foundVia: "Enquiry link", status: "enquiry" }, undefined, undefined, eventId);
  if (config.questionnaire && !event.questionnaires?.length) attachProspectQuestionnaire(event.id, config.questionnaire);
  updatePlannerEvent(event.id, current => ({ ...current, prospect: { ...current.prospect!, enquiryToken: token } }));
  const receipt: EnquiryReceipt = { token, eventId: event.id, name: draft.clientName.trim(), email: draft.email.trim(), createAccount };
  window.localStorage.setItem(receiptKey, JSON.stringify([...read<EnquiryReceipt[]>(receiptKey, []), receipt]));
  window.dispatchEvent(new Event(changed));
  return receipt;
}
export function claimEnquiry(token: string) {
  const receipt = getEnquiryReceipt(token);
  if (!receipt) throw Error("This enquiry could not be found.");
  window.localStorage.setItem(receiptKey, JSON.stringify(read<EnquiryReceipt[]>(receiptKey, []).map(entry => entry.token === token ? { ...entry, claimed: true } : entry)));
  window.sessionStorage.setItem("nxtevnt.client.enquiry", token);
  window.sessionStorage.setItem("nxtevnt-account-type", "client");
  window.dispatchEvent(new Event(changed));
}
