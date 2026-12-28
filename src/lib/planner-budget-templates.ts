"use client";

import { useMemo, useSyncExternalStore } from "react";
import { budgetTemplates, type BudgetTemplate, type BudgetTemplateLine } from "@/lib/event-setup-templates";
import { validBudgetLines } from "@/lib/budget-fit";

const storageKey = "nxtevnt.planner.budget-templates.v1";
const changedEvent = "nxtevnt:budget-templates-changed";

function readRaw() {
  try { return typeof window === "undefined" ? "[]" : window.localStorage.getItem(storageKey) ?? "[]"; }
  catch { return "[]"; }
}

function readSavedTemplates(raw: string): BudgetTemplate[] {
  try {
    const templates: unknown = JSON.parse(raw);
    return Array.isArray(templates) ? templates.filter(template => template && typeof template.id === "string" && typeof template.name === "string"
      && typeof template.description === "string" && Number.isSafeInteger(template.baselineGuests) && template.baselineGuests > 0
      && validBudgetLines(template.items)) : [];
  } catch { return []; }
}

function subscribe(callback: () => void) {
  window.addEventListener(changedEvent, callback);
  window.addEventListener("storage", callback);
  return () => { window.removeEventListener(changedEvent, callback); window.removeEventListener("storage", callback); };
}

export function getBudgetTemplates() {
  return [...budgetTemplates, ...readSavedTemplates(readRaw())];
}

export function useBudgetTemplates() {
  const raw = useSyncExternalStore(subscribe, readRaw, () => "[]");
  return useMemo(() => [...budgetTemplates, ...readSavedTemplates(raw)], [raw]);
}

export function saveFittedBudgetTemplate(name: string, source: BudgetTemplate, guests: number, items: BudgetTemplateLine[]) {
  const cleanName = name.trim().replace(/\s+/g, " ");
  if (cleanName.length < 3 || cleanName.length > 80) throw new Error("Enter a name between 3 and 80 characters.");
  if (!validBudgetLines(items) || !Number.isSafeInteger(guests) || guests <= 0) throw new Error("Check the fitted prices before saving.");
  const saved = readSavedTemplates(readRaw());
  if ([...budgetTemplates, ...saved].some(template => template.name.toLowerCase() === cleanName.toLowerCase())) throw new Error("A budget template already has that name.");
  const template: BudgetTemplate = { id: crypto.randomUUID(), name: cleanName, description: `Fitted from ${source.name}.`, baselineGuests: guests, items };
  window.localStorage.setItem(storageKey, JSON.stringify([...saved, template]));
  window.dispatchEvent(new Event(changedEvent));
  return template;
}

export function createBudgetTemplate(input: Omit<BudgetTemplate, "id"> & { items: BudgetTemplateLine[] }, previous?: BudgetTemplate) {
  const saved = readSavedTemplates(readRaw());
  if (previous && (budgetTemplates.some(item => item.id === previous.id) || !saved.some(item => item.id === previous.id))) throw Error("System templates cannot be edited. Edit a copy instead.");
  if (previous && JSON.stringify(saved.find(item => item.id === previous.id)) !== JSON.stringify(previous)) throw Error("This template changed. Close and reopen it before editing.");
  const name = input.name.trim().replace(/\s+/g, " ");
  if (name.length < 3 || name.length > 80) throw Error("Use a template name of 3–80 characters.");
  if (!Number.isSafeInteger(input.baselineGuests) || input.baselineGuests < 1 || !validBudgetLines(input.items)) throw Error("Add a guest count and complete each item’s group, name and pricing.");
  if ([...budgetTemplates, ...saved].some(item => item.id !== previous?.id && item.name.toLowerCase() === name.toLowerCase())) throw Error("A budget template already has that name.");
  const template: BudgetTemplate = { ...input, id: previous?.id ?? crypto.randomUUID(), name, description: input.description.trim(), items: input.items.map(item => ({ ...item, group: item.group.trim(), name: item.name.trim() })) };
  window.localStorage.setItem(storageKey, JSON.stringify(previous ? saved.map(item => item.id === previous.id ? template : item) : [...saved, template])); window.dispatchEvent(new Event(changedEvent)); return template;
}

export function deleteBudgetTemplate(id: string) {
  if (budgetTemplates.some(item => item.id === id)) throw Error("System templates cannot be deleted.");
  const saved = readSavedTemplates(readRaw());
  window.localStorage.setItem(storageKey, JSON.stringify(saved.filter(item => item.id !== id)));
  window.dispatchEvent(new Event(changedEvent));
}
