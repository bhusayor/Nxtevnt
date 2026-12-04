"use client";

import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import Image from "next/image";
import { Check, ChevronDown, ChevronRight, LockSimple, Microphone, RotateCcw, Save, X } from "@/components/ui/icons";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { pricingOptions, rateLabels } from "@/lib/budget-pricing";
import { fitBudget, type FitLineEdits } from "@/lib/budget-fit";
import { budgetEstimateTotal, priceBudgetLines, type BudgetTemplate, type BudgetTemplateLine } from "@/lib/event-setup-templates";
import { formatBudgetMoney } from "@/lib/planner-budget";
import { saveFittedBudgetTemplate } from "@/lib/planner-budget-templates";
import { cn } from "@/lib/utils/cn";
import { BudgetAmountInput, budgetAmountValue, formatBudgetAmountInput } from "./budget/budget-amount-input";
import { BudgetGroupBadge } from "./budget/budget-group-icon";

const money = (value: number) => formatBudgetMoney(value, "NGN");
const preventSubmit = (e: KeyboardEvent<HTMLInputElement>) => { if (e.key === "Enter") e.preventDefault(); };

type VoiceRecognition = {
  lang: string;
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
};
type VoiceWindow = Window & { SpeechRecognition?: new () => VoiceRecognition; webkitSpeechRecognition?: new () => VoiceRecognition };

function usePriorityDictation(onText: (text: string) => void) {
  const recognition = useRef<VoiceRecognition | null>(null);
  const [listening, setListening] = useState(false);
  const [voiceError, setVoiceError] = useState("");
  useEffect(() => () => recognition.current?.abort(), []);

  function toggleVoice() {
    if (recognition.current) { recognition.current.stop(); return; }
    const voiceWindow = window as VoiceWindow;
    const Recognition = voiceWindow.SpeechRecognition ?? voiceWindow.webkitSpeechRecognition;
    if (!Recognition) { setVoiceError("Voice input is unavailable in this browser. You can type your priorities below."); return; }
    const active = new Recognition();
    active.lang = "en-NG";
    active.onresult = event => {
      if (recognition.current !== active) return;
      const transcript = Array.from(event.results).map(result => result[0]?.transcript ?? "").join(" ").trim();
      if (transcript) onText(transcript);
    };
    active.onerror = event => {
      setVoiceError(event.error === "not-allowed" ? "Allow microphone access in your browser, or type your priorities." : "Voice input stopped. Try again, or type your priorities.");
    };
    active.onend = () => {
      if (recognition.current !== active) return;
      recognition.current = null;
      setListening(false);
    };
    recognition.current = active;
    setVoiceError("");
    setListening(true);
    try { active.start(); }
    catch { recognition.current = null; setListening(false); setVoiceError("Voice input couldn’t start. Try again, or type your priorities."); }
  }
  return { listening, voiceError, toggleVoice };
}

function NimiMark() {
  return <span className="grid size-9 shrink-0 place-items-center rounded-full bg-[#e9f0e6]" aria-hidden="true">
    <Image src="/images/brand/nimi-character.webp" width={30} height={30} alt="" />
  </span>;
}

type FitResult = ReturnType<typeof fitBudget>;
type LineDraft = { rate: string; quantity?: string; held: boolean };

export function CreateEventBudgetFit({ template, guests, target, originalItems, appliedItems, onApply, onUndo }: {
  template: BudgetTemplate; guests: number; target: number; originalItems: BudgetTemplateLine[]; appliedItems?: BudgetTemplateLine[];
  onApply: (items: BudgetTemplateLine[]) => void; onUndo: () => void;
}) {
  const startItems = appliedItems ?? originalItems;
  const startingTotal = budgetEstimateTotal(priceBudgetLines(startItems, guests));
  const [open, setOpen] = useState(false);
  const [notes, setNotes] = useState("");
  const [usedNotes, setUsedNotes] = useState("");
  const [result, setResult] = useState<FitResult>();
  const [edits, setEdits] = useState<Record<number, LineDraft>>({});
  const [templateName, setTemplateName] = useState<string>();
  const [savedName, setSavedName] = useState("");
  const [saveError, setSaveError] = useState("");
  const { listening, voiceError, toggleVoice } = usePriorityDictation(text => setNotes(previous => [previous.trim(), text].filter(Boolean).join(" ").slice(0, 500)));
  const overrides: FitLineEdits = {};
  let valid = true;
  for (const [key, draft] of Object.entries(edits)) {
    const unitPrice = budgetAmountValue(draft.rate);
    const quantity = draft.quantity === undefined ? undefined : Number(draft.quantity);
    const line = startItems[Number(key)];
    const units = quantity ?? (line.pricedAs === "per-guest" ? guests : line.quantity ?? 1);
    if (!draft.rate || unitPrice < 0 || !Number.isSafeInteger(Math.round(unitPrice * 100) * units)
      || (quantity !== undefined && (!Number.isSafeInteger(quantity) || quantity < 1 || quantity > 100_000))) {
      valid = false;
      continue;
    }
    overrides[Number(key)] = quantity === undefined ? { unitPrice } : { unitPrice, quantity };
  }

  function runFit(priorities: string) {
    if (!valid) return;
    setUsedNotes(priorities);
    setResult(fitBudget(startItems, guests, target, priorities, overrides));
  }

  function accept(items: BudgetTemplateLine[]) {
    onApply(items);
    setOpen(false);
    setResult(undefined);
    setEdits({});
    setSavedName("");
    setTemplateName(undefined);
  }

  function saveTemplate() {
    if (!appliedItems || templateName === undefined) return;
    try {
      const saved = saveFittedBudgetTemplate(templateName, template, guests, appliedItems);
      setSavedName(saved.name);
      setTemplateName(undefined);
      setSaveError("");
    } catch (error) {
      setSaveError(error instanceof Error ? error.message : "The template couldn’t be saved.");
    }
  }

  if (startingTotal <= target && !appliedItems) return null;

  const rows = result ? priceBudgetLines(result.items.map((item, index) => ({ ...item, ...overrides[index] })), guests) : [];
  const fittedTotal = budgetEstimateTotal(rows);
  const before = priceBudgetLines(startItems, guests);
  const comparisons = [...new Set(rows.map(row => row.group))].map(name => {
    const lines = rows.map((row, index) => ({ row, previous: before[index], index })).filter(line => line.row.group === name);
    return { name, lines, before: budgetEstimateTotal(lines.map(line => line.previous)), after: budgetEstimateTotal(lines.map(line => line.row)),
      kept: lines.every(line => result?.directions.get(line.index) === "protect" && !edits[line.index]) };
  });

  return <div className="min-w-0 space-y-3">
    {appliedItems && <section className="rounded-xl border border-[#dce6db] bg-[#f5f9f4] p-4" aria-label="Applied budget fit">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2.5">
          <span className="grid size-8 shrink-0 place-items-center rounded-full bg-[#e4eee1] text-brand-primary"><Check className="size-4" aria-hidden="true" /></span>
          <div>
            <p className="text-sm font-semibold">Fitted to {money(startingTotal)}</p>
            <p className="mt-1 text-xs leading-5 text-text-secondary">These prices will start your event budget. You can fine-tune them in Budget.</p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          <Button type="button" size="sm" variant="outline" leadingIcon={<Save className="size-4" aria-hidden="true" />} onClick={() => { setSavedName(""); setSaveError(""); setTemplateName(`${template.name.slice(0, 68)} · fitted`); }}>Save as template</Button>
          <Button type="button" size="sm" variant="ghost" leadingIcon={<RotateCcw className="size-4" aria-hidden="true" />} onClick={() => { setOpen(false); setResult(undefined); setEdits({}); setTemplateName(undefined); setSavedName(""); onUndo(); }}>Undo</Button>
        </div>
      </div>
      {templateName !== undefined && <div className="mt-3 flex flex-wrap items-end gap-2 border-t border-border-subtle pt-3">
        <div className="min-w-48 flex-1"><Input label="Template name" value={templateName} maxLength={80} onChange={e => setTemplateName(e.target.value)}
          onKeyDown={e => { preventSubmit(e); if (e.key === "Enter") saveTemplate(); }} /></div>
        <Button type="button" size="sm" variant="ghost" onClick={() => { setTemplateName(undefined); setSaveError(""); }}>Cancel</Button>
        <Button type="button" size="sm" onClick={saveTemplate} disabled={!templateName.trim()}>Save template</Button>
      </div>}
      {saveError && <p className="mt-2 text-sm text-error" role="alert">{saveError}</p>}
      {savedName && <p className="mt-3 text-sm text-brand-primary" role="status">Saved “{savedName}” in <a className="font-semibold underline underline-offset-2" href="/planner/templates?tab=budgets" target="_blank" rel="noreferrer">Templates → Budgets</a>. Your original template is unchanged.</p>}
    </section>}
    {!open && target > 0 && startingTotal > target && <button type="button" onClick={() => setOpen(true)}
      className="flex w-full items-center gap-3 rounded-xl border border-border-subtle bg-white px-3.5 py-3 text-left hover:border-brand-primary/40 hover:bg-[#f8faf6] focus-visible:outline-2 focus-visible:outline-brand-primary">
      <NimiMark />
      <span className="min-w-0 flex-1 text-sm font-semibold">Ask Nimi to fit this to the client’s budget</span>
      <ChevronRight className="size-4 shrink-0 text-brand-primary" aria-hidden="true" />
    </button>}
    {open && <section aria-label="Fit the event budget" className="space-y-4 rounded-xl border border-[#dce6db] bg-white p-3.5 sm:p-4">
      <div className="flex items-start gap-2.5">
        <NimiMark />
        <div className="min-w-0 flex-1">
          <h4 className="break-words text-sm font-semibold">Fit {money(startingTotal)} into {money(target)}</h4>
          <p className="mt-1 text-xs leading-5 text-text-secondary">Nimi, our assistant, can make a first pass.</p>
        </div>
        <button type="button" aria-label="Close budget fit" onClick={() => { setOpen(false); setResult(undefined); setEdits({}); }} className="grid size-8 shrink-0 place-items-center rounded-lg text-text-secondary hover:bg-background-subtle"><X className="size-4" aria-hidden="true" /></button>
      </div>
      {!result ? <>
        <Textarea label="What matters most to the client?" optional rows={3} value={notes} maxLength={500} onChange={e => setNotes(e.target.value)}
          placeholder="Food and photos matter most. Décor can be simpler." className="text-base sm:text-sm" />
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Button type="button" size="sm" variant="outline" aria-pressed={listening} leadingIcon={<Microphone className="size-4" aria-hidden="true" />} onClick={toggleVoice}>{listening ? "Stop listening" : "Speak priorities"}</Button>
          <div className="flex flex-wrap gap-2">
            <Button type="button" size="sm" variant="ghost" disabled={listening || !valid} onClick={() => runFit("")}>Just trim evenly</Button>
            <Button type="button" size="sm" disabled={listening || !valid} onClick={() => runFit(notes.trim())}>Fit it</Button>
          </div>
        </div>
        {voiceError && <p className="text-xs text-error" role="status">{voiceError}</p>}
        {!valid && <p className="text-xs text-error">Review edited rates and quantities before running the fit again.</p>}
      </> : <>
        <div className="rounded-lg bg-[#f2f6ee] px-3 py-2.5 text-xs leading-5 text-text-primary" role="status">
          {!usedNotes ? (Object.keys(edits).length ? "Trimming unlocked lines evenly." : "Trimming all lines evenly.")
            : !result.kept.length && !result.trimFirst.length ? "Nimi didn’t match those priorities to a budget item. Review the even trim or change the priorities."
              : [result.kept.length ? `Protecting ${result.kept.join(", ")}` : "", result.trimFirst.length ? `Trimming ${result.trimFirst.join(", ")} first` : ""].filter(Boolean).join(". ") + "."}
        </div>
        <div className="divide-y divide-border-subtle rounded-xl border border-border-subtle">
          {comparisons.map(group => <details key={group.name} className="group">
            <summary className="flex cursor-pointer list-none flex-wrap items-center justify-between gap-2 px-3 py-3 [&::-webkit-details-marker]:hidden">
              <span className="flex min-w-0 items-center gap-2 text-sm font-semibold">
                <BudgetGroupBadge name={group.name} />{group.name}
                {group.kept && <span className="rounded-full bg-[#e6f0e4] px-2 py-0.5 text-[11px] text-brand-primary">Kept</span>}
              </span>
              <span className="flex flex-wrap items-center gap-2 text-xs tabular-nums"><del className="text-text-secondary">{money(group.before)}</del><strong>{money(group.after)}</strong><ChevronDown className="size-4 text-text-tertiary group-open:rotate-180" aria-hidden="true" /></span>
            </summary>
            <ul className="divide-y divide-border-subtle border-t border-border-subtle bg-[#fbfcfa] px-3">
              {group.lines.map(({ row, previous, index }) => {
                const edit = edits[index];
                const quantityEditable = row.pricedAs === "per-quantity" || row.pricedAs === "per-trip";
                const displayRate = edit?.rate ?? formatBudgetAmountInput(String(row.unitPrice));
                const displayQuantity = edit?.quantity ?? String(row.quantity);
                function changeEdit(next: Partial<LineDraft>) {
                  setEdits(current => ({ ...current, [index]: { rate: displayRate, quantity: quantityEditable ? displayQuantity : undefined, held: edit?.held ?? false, ...next } }));
                }
                return <li key={index} className="space-y-2.5 py-3">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div><p className="text-sm font-semibold">{row.name}</p><p className="mt-1 text-xs text-text-secondary">{pricingOptions.find(option => option.value === row.pricedAs)?.label} · <del>{money(previous.unitPrice)}</del> <span aria-hidden="true">→</span> <span className="sr-only">to</span> {money(row.unitPrice)}{row.pricedAs === "per-guest" ? ` × ${guests.toLocaleString("en-NG")} guests` : ""}</p></div>
                    <strong className="text-xs tabular-nums">{money(row.amount)}</strong>
                  </div>
                  <div className={cn("grid items-end gap-2", quantityEditable ? "sm:grid-cols-[minmax(0,1fr)_minmax(0,0.65fr)_auto]" : "sm:grid-cols-[minmax(0,1fr)_auto]")}>
                    <BudgetAmountInput label={rateLabels[row.pricedAs]} aria-label={`${rateLabels[row.pricedAs]} for ${row.name}`} value={displayRate} disabled={edit?.held} onChange={rate => changeEdit({ rate })} onKeyDown={preventSubmit} className="text-base sm:text-sm" />
                    {quantityEditable && <Input label="Quantity" aria-label={`Quantity for ${row.name}`} inputMode="numeric" value={displayQuantity} disabled={edit?.held} onChange={e => changeEdit({ quantity: e.target.value.replace(/\D/g, "").slice(0, 6) })} onKeyDown={preventSubmit} className="text-base sm:text-sm" />}
                    <Button type="button" size="sm" variant="outline" aria-label={edit?.held ? `Unlock ${row.name}` : `Hold ${row.name}`} aria-pressed={!!edit?.held} leadingIcon={<LockSimple className="size-3.5" aria-hidden="true" />} onClick={() => {
                      if (edit?.held) {
                        setEdits(current => { const next = { ...current }; delete next[index]; return next; });
                      } else changeEdit({ held: true });
                    }}>{edit?.held ? "Held" : "Hold"}</Button>
                  </div>
                  {edit && <p className="text-xs text-text-secondary">{edit.held ? "Held at this price on the next pass." : "Your edit will stay on the next pass."}</p>}
                </li>;
              })}
            </ul>
          </details>)}
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
          <span className="font-medium">Fitted estimate</span>
          <strong className={fittedTotal <= target ? "text-brand-primary" : "text-error"} aria-live="polite">{money(fittedTotal)}</strong>
        </div>
        <p className="text-xs leading-5 text-text-secondary">A rough starting estimate. Confirm prices with vendors before booking.</p>
        {(!valid || fittedTotal > target) && <p className="text-xs leading-5 text-error" role="status">{valid ? `${money(fittedTotal - target)} over target. Rebalance, change priorities or free up a held line.` : "Enter a valid price and a whole quantity above zero."}</p>}
        <div className="flex flex-wrap justify-end gap-2">
          <Button type="button" size="sm" variant="ghost" disabled={!valid} onClick={() => setResult(undefined)}>Change priorities</Button>
          {Object.keys(edits).length > 0 && <Button type="button" size="sm" variant="outline" disabled={!valid} onClick={() => runFit(usedNotes)}>Rebalance around edits</Button>}
          <Button type="button" size="sm" disabled={!valid || fittedTotal > target} onClick={() => accept(result.items.map((item, index) => ({ ...item, ...overrides[index] })))}>Use this fit</Button>
        </div>
      </>}
    </section>}
  </div>;
}
