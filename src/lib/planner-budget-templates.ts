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
