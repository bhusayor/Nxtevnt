"use client";

import { useMemo, useSyncExternalStore } from "react";
import { milestoneTemplates, type MilestoneTemplate } from "@/lib/event-setup-templates";
import { isTaskActive, type EventItem, type PlannerEvent } from "@/lib/planner-events";

const storageKey = "nxtevnt.planner.task-templates.v1";
const changedEvent = "nxtevnt:task-templates-changed";
const emptyRaw = "[]";

function getRaw() {
  if (typeof window === "undefined") return emptyRaw;
  try { return window.localStorage.getItem(storageKey) ?? emptyRaw; }
  catch { return emptyRaw; }
}

function parseTemplates(raw: string): MilestoneTemplate[] {
  try {
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((entry): entry is MilestoneTemplate =>
      entry !== null && typeof entry === "object" && typeof entry.id === "string" &&
      typeof entry.name === "string" && typeof entry.description === "string" &&
      Array.isArray(entry.milestones) && entry.milestones.every((milestone: unknown) =>
        milestone !== null && typeof milestone === "object" &&
        "title" in milestone && typeof milestone.title === "string" &&
        "tasks" in milestone && Array.isArray(milestone.tasks),
      ),
    ) : [];
  } catch { return []; }
}

function subscribe(callback: () => void) {
  window.addEventListener(changedEvent, callback);
  window.addEventListener("storage", callback);
  return () => { window.removeEventListener(changedEvent, callback); window.removeEventListener("storage", callback); };
}

export function useMilestoneTemplates() {
  const raw = useSyncExternalStore(subscribe, getRaw, () => emptyRaw);
  return useMemo(() => [...milestoneTemplates, ...parseTemplates(raw)], [raw]);
}

function daysBefore(eventDate: string, dueDate?: string) {
  if (!dueDate) return undefined;
  const eventTime = Date.parse(`${eventDate}T12:00:00`);
  const dueTime = Date.parse(`${dueDate}T12:00:00`);
  return Number.isFinite(eventTime) && Number.isFinite(dueTime) ? Math.round((eventTime - dueTime) / 86_400_000) : undefined;
}

function templateTasks(event: PlannerEvent, tasks: EventItem[]) {
  return tasks.filter(isTaskActive).map((task) => ({
    title: task.title,
    daysBefore: daysBefore(event.date, task.dueDate),
    detail: task.detail,
    priority: task.priority,
    clientVisible: task.clientVisible,
  }));
}

export function savePlannerTaskTemplate(event: PlannerEvent, name: string) {
  const cleanName = name.trim().replace(/\s+/g, " ");
  if (cleanName.length < 3 || cleanName.length > 80) throw new Error("Enter a template name between 3 and 80 characters.");
  const saved = parseTemplates(getRaw());
  if ([...milestoneTemplates, ...saved].some((template) => template.name.toLocaleLowerCase() === cleanName.toLocaleLowerCase())) throw new Error("A template with that name already exists.");
  const groups = event.taskGroups ?? [];
  const milestones = groups.map((group) => ({
    title: group.title,
    description: group.description,
    daysBefore: daysBefore(event.date, group.dueDate),
    tasks: templateTasks(event, event.sections.tasks.filter((task) => task.groupId === group.id)),
  }));
  const groupIds = new Set(groups.map((group) => group.id));
  const otherTasks = event.sections.tasks.filter((task) => !task.groupId || !groupIds.has(task.groupId));
  if (otherTasks.length) milestones.push({ title: "Other tasks", description: undefined, daysBefore: undefined, tasks: templateTasks(event, otherTasks) });
  if (!milestones.length) throw new Error("Add a milestone or task before saving a template.");
  const template: MilestoneTemplate = { id: crypto.randomUUID(), name: cleanName, description: `Saved from ${event.name}`, milestones };
  window.localStorage.setItem(storageKey, JSON.stringify([...saved, template]));
  window.dispatchEvent(new Event(changedEvent));
  return template;
}


export function createMilestoneTemplate(input: Omit<MilestoneTemplate, "id">, previous?: MilestoneTemplate) {
  const name = input.name.trim().replace(/\s+/g, " ");
  if (name.length < 3 || name.length > 80) throw Error("Use a template name of 3–80 characters.");
  const validDays = (days?: number) => days === undefined || Number.isSafeInteger(days) && Math.abs(days) <= 3650;
  if (!input.milestones.length || input.milestones.some(group => !group.title.trim() || !validDays(group.daysBefore) || !group.tasks.length || group.tasks.some(task => !task.title.trim() || !validDays(task.daysBefore)))) throw Error("Name each milestone and add at least one named task. Use whole days within 10 years of the event.");
  const saved = parseTemplates(getRaw());
  if (previous && (milestoneTemplates.some(item => item.id === previous.id) || !saved.some(item => item.id === previous.id))) throw Error("System templates cannot be edited. Edit a copy instead.");
  if (previous && JSON.stringify(saved.find(item => item.id === previous.id)) !== JSON.stringify(previous)) throw Error("This template changed. Close and reopen it before editing.");
  if ([...milestoneTemplates, ...saved].some(item => item.id !== previous?.id && item.name.toLowerCase() === name.toLowerCase())) throw Error("A milestone template already has that name.");
  const template: MilestoneTemplate = { ...input, id: previous?.id ?? crypto.randomUUID(), name, description: input.description.trim(), milestones: input.milestones.map(group => ({ ...group, title: group.title.trim(), tasks: group.tasks.map(task => ({ ...task, title: task.title.trim() })) })) };
  window.localStorage.setItem(storageKey, JSON.stringify(previous ? saved.map(item => item.id === previous.id ? template : item) : [...saved, template])); window.dispatchEvent(new Event(changedEvent)); return template;
}

export function deleteMilestoneTemplate(id: string) {
  if (milestoneTemplates.some(item => item.id === id)) throw Error("System templates cannot be deleted.");
  const saved = parseTemplates(getRaw());
  window.localStorage.setItem(storageKey, JSON.stringify(saved.filter(item => item.id !== id)));
  window.dispatchEvent(new Event(changedEvent));
}
