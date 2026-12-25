"use client";

import { useId, useRef, useState, type FormEvent } from "react";
import Image from "next/image";
import { Button } from "@/components/ui/button";
import { FormField, fieldControlStyles } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { BriefcaseBusiness, FileText, FolderPlus, UploadCloud } from "@/components/ui/icons";
import { deleteBudgetAttachments, saveBudgetAttachments, validateBudgetAttachment } from "@/lib/budget-attachments";
import { budgetGroupNames, currencies, formatBudgetMoney, isBooked, type BudgetAttachment, type BudgetGroup, type BudgetItem } from "@/lib/planner-budget";
import { applyQuoteExampleAction, saveQuoteWithItem, validateQuotePrice } from "@/lib/event-quote-store";
import { quoteGroupForService, type QuoteItemChoice } from "@/lib/quote-budget-item";
import { isArchivedQuote, quoteChannels, quoteValue, readQuoteDraft, type EventQuote, type QuoteChannel, type QuotePrice, type SavedQuote } from "@/lib/event-quotes";
import { type PlannerEvent } from "@/lib/planner-events";
import { usePlannerTeam } from "@/lib/planner-team";
import { cn } from "@/lib/utils/cn";
import { EventDatePicker } from "../event-date-time-fields";
import { ServiceDialog } from "../guest-services/service-ui";
import { BudgetAmountInput, budgetAmountValue, formatBudgetAmountInput } from "./budget-amount-input";
import { QuoteBudgetItemPicker } from "./quote-budget-item-picker";
import { QuoteChannelPicker } from "./quote-channels";
import { QuoteServicePicker } from "./quote-service-picker";

const control = "h-11 min-w-0 text-base sm:text-sm";
const section = "min-w-0 space-y-3 rounded-xl border border-border-subtle p-3.5 sm:p-4";
const sectionHeading = "text-sm font-semibold text-text-primary";

export type PriceDraft = {
  amount: string; currency: string; validUntil: string; deposit: string; depositUnit: "amount" | "percent"; includes: string; rate: string;
  file?: File; attachments?: BudgetAttachment[];
};

export function priceDraft(currency: string, previous?: QuotePrice): PriceDraft {
  return {
    amount: previous ? formatBudgetAmountInput(String(previous.amount)) : "", currency: previous?.currency ?? currency, validUntil: previous?.validUntil || "",
    deposit: previous?.deposit === undefined ? "" : formatBudgetAmountInput(String(previous.deposit)), depositUnit: previous?.depositUnit ?? "amount", includes: previous?.includes || "",
    rate: previous?.rateCurrency === currency ? String(previous.rate ?? "") : "", attachments: previous?.attachments,
  };
}

export function makeQuotePrice(draft: PriceDraft, currency: string): QuotePrice {
  const price: QuotePrice = {
    amount: budgetAmountValue(draft.amount), currency: draft.currency, validUntil: draft.validUntil || undefined,
    deposit: draft.deposit === "" ? undefined : budgetAmountValue(draft.deposit), depositUnit: draft.deposit && draft.depositUnit === "percent" ? "percent" : undefined, includes: draft.includes.trim() || undefined,
    rate: draft.currency !== currency && draft.rate !== "" ? Number(draft.rate) : undefined,
    rateCurrency: draft.currency !== currency && draft.rate !== "" ? currency : undefined, attachments: draft.attachments,
  };
  validateQuotePrice(price, currency);
  return price;
}

export async function withQuoteAttachment(price: QuotePrice, file: File | undefined, save: (price: QuotePrice) => void) {
  if (!file) { save(price); return; }
  const error = validateBudgetAttachment(file);
  if (error) throw Error(error);
  const attachment = { id: `quote-file:${crypto.randomUUID()}`, name: file.name, type: file.type, size: file.size };
  await saveBudgetAttachments([{ attachment, file }]);
  try { save({ ...price, attachments: [attachment] }); }
  catch (problem) { await deleteBudgetAttachments([attachment.id], true).catch(() => undefined); throw problem; }
}

export function QuotePriceFields({ draft, setDraft, currency, budget, previous }: {
  draft: PriceDraft; setDraft: (draft: PriceDraft) => void; currency: string; budget?: number; previous?: QuotePrice;
}) {
  const validityId = useId();
  const set = (change: Partial<PriceDraft>) => setDraft({ ...draft, ...change });
  const amount = quoteValue({ amount: budgetAmountValue(draft.amount), currency: draft.currency, rate: Number(draft.rate), rateCurrency: currency }, currency);
  const variance = amount !== undefined && amount > 0 && budget !== undefined && budget > 0 ? amount - budget : undefined;
  const availableCurrencies = [...new Set([...currencies.map(item => item.code), currency, draft.currency])];
  return <div className="min-w-0 space-y-4">
    <div className="grid min-w-0 items-start gap-3 sm:grid-cols-[minmax(0,1fr)_minmax(7.25rem,.6fr)_minmax(0,1fr)]">
      <BudgetAmountInput label="Quoted amount" required className={control} value={draft.amount} onChange={amount => set({ amount })} />
      <Select label="Currency" className={control} value={draft.currency} options={availableCurrencies.map(value => ({ value, label: value }))} onValueChange={value => set({ currency: value, rate: "" })} />
      <div className="grid min-w-0 gap-2">
        <span className="type-label text-text-primary">Item budget</span>
        <p className="flex min-h-11 items-center break-all rounded-lg border border-border-subtle bg-background-subtle px-3 text-sm font-semibold tabular-nums">{budget ? formatBudgetMoney(budget, currency) : "Not set"}</p>
      </div>
    </div>
    {(previous || budget) && <div className="flex min-h-5 flex-wrap gap-x-3 gap-y-1 text-sm leading-5 text-text-secondary">
      {previous && <p>Previous price <strong>{formatBudgetMoney(previous.amount, previous.currency)}</strong></p>}
      {budget ? <p aria-live="polite" className={variance && variance > 0 ? "font-semibold text-[#905519]" : "font-semibold text-brand-primary"}>
        {variance === undefined ? "Enter an amount to compare with the budget." : variance === 0 ? "Matches the item budget" : `${formatBudgetMoney(Math.abs(variance), currency)} ${variance > 0 ? "over" : "under"} budget`}
      </p> : null}
    </div>}
    {draft.currency !== currency && <div className="rounded-xl border border-border-subtle bg-[#f7f9f5] p-3">
      <Input label={`Conversion rate to ${currency}`} className={control} type="number" min="0.00000001" step="any" value={draft.rate} onChange={e => set({ rate: e.target.value })} placeholder={`1 ${draft.currency} = … ${currency}`} />
      <p className="mt-2 text-sm leading-5 text-text-secondary">{amount !== undefined ? `Converted total ${formatBudgetMoney(amount, currency)}.` : "Enter a rate to compare this quote with the event budget."}</p>
    </div>}
    <div className="grid min-w-0 items-start gap-3 sm:grid-cols-2">
      <div className="min-w-0">
        <EventDatePicker id={validityId} label="Valid until" allowPast layer="z-[80]" triggerClassName={`${control} min-h-11`} value={draft.validUntil} onChange={validUntil => set({ validUntil })} />
        {draft.validUntil && <button type="button" className="mt-1 text-sm text-text-secondary underline-offset-4 hover:underline" onClick={() => set({ validUntil: "" })}>Clear date</button>}
      </div>
      <div className="grid min-w-0 items-start grid-cols-[minmax(0,1fr)_5rem] gap-2 sm:grid-cols-[minmax(0,1fr)_5.75rem]">
        <BudgetAmountInput label="Deposit" className={control} value={draft.deposit} onChange={deposit => set({ deposit })} />
        <Select label="Unit" className={control} value={draft.depositUnit} options={[{ value: "amount", label: draft.currency }, { value: "percent", label: "%" }]} onValueChange={value => set({ depositUnit: value === "percent" ? "percent" : "amount" })} />
      </div>
    </div>
    <Textarea label="What’s included" className="min-h-20 text-base sm:text-sm" rows={2} maxLength={3000} value={draft.includes} onChange={e => set({ includes: e.target.value })} />
    <div className="rounded-xl border border-dashed border-border-default p-3">
      <label className="inline-flex cursor-pointer">
        <input type="file" aria-label="Quote file" accept=".pdf,.png,.jpg,.jpeg,.webp,.gif,.doc,.docx,.xls,.xlsx,.xlsm,.csv,.txt" className="peer sr-only" onChange={e => { const file = e.target.files?.[0]; if (file) set({ file }); }} />
        <span className="flex min-h-9 items-center gap-2 rounded-md px-2 text-sm font-semibold text-brand-primary hover:bg-background-subtle peer-focus-visible:outline-2 peer-focus-visible:outline-brand-primary"><FileText className="size-4" aria-hidden="true" />{draft.file || draft.attachments?.length ? "Replace quote file" : "Attach quote file"}</span>
      </label>
      {draft.file ? <p className="mt-2 break-words text-sm text-text-secondary">Attached for saving · {draft.file.name}</p> : draft.attachments?.map(file => <p className="mt-2 break-words text-sm text-text-secondary" key={file.id}>{file.name}</p>)}
    </div>
  </div>;
}

type FormMode = "add" | "edit" | "assign";
export function EventQuoteForm({ event, groups, items, quotes, vendorNames, mode, quote, initialItem, onClose, onSaved }: {
  event: PlannerEvent; groups: BudgetGroup[]; items: BudgetItem[]; quotes: EventQuote[];
  vendorNames: string[]; mode: FormMode; quote?: EventQuote; initialItem?: string; onClose: () => void; onSaved: (message: string, undo?: () => void) => void;
}) {
  const currency = event.currency || "NGN";
  const formId = useId();
  const defaultGroup = groups[0]?.name ?? budgetGroupNames[0];
  const [choice, setChoice] = useState<QuoteItemChoice>({ itemId: quote?.item?.id || initialItem || (items.length ? "" : "new"), name: "", service: "", groupName: defaultGroup, budget: "" });
  const team = usePlannerTeam();
  const [vendor, setVendor] = useState(quote?.vendor ?? "");
  const [phone, setPhone] = useState(quote?.phone ?? "");
  const [email, setEmail] = useState(quote?.email ?? "");
  const [receivedBy, setReceivedBy] = useState(quote?.entries.findLast(entry => entry.kind === "reply" && entry.receivedBy)?.receivedBy ?? "");
  const [channel, setChannel] = useState<QuoteChannel>(quote?.channel ?? "WhatsApp");
  const [notes, setNotes] = useState("");
  const [waiting, setWaiting] = useState(false);
  const [requestChannel, setRequestChannel] = useState<QuoteChannel>("WhatsApp");
  const [requestScope, setRequestScope] = useState("");
  const [draft, setDraft] = useState(() => priceDraft(currency, quote?.price));
  const uploadInput = useRef<HTMLInputElement>(null);
  const readingFile = useRef(false);
  const [dragging, setDragging] = useState(false);
  const [pasted, setPasted] = useState("");
  const [documentText, setDocumentText] = useState("");
  const [reviewedDraft, setReviewedDraft] = useState(false);
  const [reading, setReading] = useState(false);
  const [readResult, setReadResult] = useState("");
  const [readError, setReadError] = useState("");
  const [confirmation, setConfirmation] = useState<{ target: EventQuote; price: QuotePrice }>();
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const item = items.find(row => row.id === choice.itemId);
  const budget = choice.itemId === "new" && choice.budget !== "" ? budgetAmountValue(choice.budget) : item?.budgeted;
  const editing = mode === "edit";
  const assigning = mode === "assign";
  const adding = mode === "add";
  const asking = adding && waiting;
  const priced = (adding && !asking) || (editing && Boolean(quote?.price));
  const matches = reviewedDraft && adding && priced && item && vendor.trim() && budgetAmountValue(draft.amount) > 0
    ? quotes.filter(row => row.item?.id === item.id && row.price && row.status !== "booked"
      && row.vendor.trim().toLowerCase() === vendor.trim().toLowerCase())
    : [];
  const activeMatches = matches.filter(row => !isArchivedQuote(row));
  const candidatesForUpdate = activeMatches.length ? activeMatches : matches;
  const earlier = candidatesForUpdate.length === 1 ? candidatesForUpdate[0] : undefined;
  const match = earlier?.price && (earlier.price.currency !== draft.currency || earlier.price.amount !== budgetAmountValue(draft.amount)) ? earlier : undefined;

  const title = { add: "Add quote", edit: "Edit quote", assign: "Link a budget item" }[mode];

  function fillQuoteDetails(text: string, file?: File, context = "") {
    const fromQuote = readQuoteDraft(text, [...vendorNames, ...quotes.map(row => row.vendor)]);
    const extra = readQuoteDraft(context);
    const details = {
      vendor: extra.vendor ?? fromQuote.vendor,
      amount: extra.amount ?? fromQuote.amount,
      currency: extra.amount ? extra.currency : fromQuote.currency,
      validUntil: extra.validUntil ?? fromQuote.validUntil,
      includes: extra.includes ?? fromQuote.includes,
      deposit: extra.deposit ?? fromQuote.deposit,
      depositUnit: extra.depositUnit ?? fromQuote.depositUnit,
    };
    if (details.vendor) setVendor(details.vendor.slice(0, 120));
    setDraft(previous => ({
      ...previous,
      file: file ?? previous.file,
      amount: details.amount ? formatBudgetAmountInput(details.amount) : previous.amount,
      currency: details.currency ?? previous.currency,
      rate: details.currency && details.currency !== previous.currency ? "" : previous.rate,
      validUntil: details.validUntil ?? previous.validUntil,
      includes: details.includes?.slice(0, 3000) ?? previous.includes,
      deposit: details.deposit === undefined ? previous.deposit : formatBudgetAmountInput(details.deposit),
      depositUnit: details.depositUnit ?? previous.depositUnit,
    }));
    const quoteNotes = extra.changes ?? fromQuote.changes ?? context.trim();
    if (quoteNotes) setNotes(quoteNotes.slice(0, 3000));
    setReviewedDraft(Boolean(details.amount));
    setReadResult(details.amount && details.vendor ? "Vendor and amount filled. Check the details before saving."
      : details.amount ? "Amount filled. Check the currency and enter the vendor name."
      : details.vendor ? "Vendor filled. Enter the quoted amount in Price and terms."
      : "Enter the vendor and amount in the form below.");
    setReadError("");
  }

  async function readFile(file: File) {
    if (readingFile.current) return;
    setReadResult("");
    const invalid = /\.(pdf|jpe?g|png|webp)$/i.test(file.name) ? validateBudgetAttachment(file) : "Choose a PDF, JPG, PNG or WebP to read with Nimi.";
    if (invalid) { setReadError(invalid); return; }
    setReadError("");
    setDocumentText("");
    readingFile.current = true;
    setReading(true);
    try {
      const { readQuoteDocument } = await import("@/lib/quote-document");
      const text = await readQuoteDocument(file);
      setDocumentText(text);
      fillQuoteDetails(text, file, pasted);
    } catch (problem) {
      setDraft(previous => ({ ...previous, file }));
      const message = problem instanceof Error ? problem.message : "";
      setReadError(message.startsWith("Use a PDF of up to") ? message : "Nimi couldn’t read this file. It’s attached, so you can enter the details below.");
    } finally { readingFile.current = false; setReading(false); }
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!choice.itemId || (choice.itemId === "new" && !choice.service) || (!assigning && !vendor.trim())) { setError("Choose a budget item or service and complete the required fields."); return; }
    if (saving || reading) return;
    const separateQuote = (e.nativeEvent as SubmitEvent).submitter?.getAttribute("value") === "separate";
    setError("");
    try {
      const now = new Date().toISOString();
      const target = confirmation?.target ?? quote ?? (reviewedDraft && !separateQuote ? match : undefined);
      const newPrice = priced && quote?.status !== "booked" ? confirmation?.price ?? makeQuotePrice(draft, currency) : undefined;
      const revising = target?.price && newPrice && (target.price.amount !== newPrice.amount || target.price.currency !== newPrice.currency);
      if (revising && !confirmation) { setConfirmation({ target, price: newPrice }); return; }
      setSaving(true);
      const id = target?.id ?? crypto.randomUUID();
      let undo: (() => void) | undefined;
      const save = (price?: QuotePrice) => { const update = (current:SavedQuote):SavedQuote => {
        if (assigning) return { ...current, updatedAt: now };
        const changed = price && (!target?.price || channel !== target.channel || (receivedBy && receivedBy !== target.entries.findLast(entry => entry.kind === "reply")?.receivedBy) || [
          "amount", "currency", "validUntil", "deposit", "depositUnit", "includes", "rate", "rateCurrency", "attachments",
        ].some(key => JSON.stringify(price[key as keyof QuotePrice]) !== JSON.stringify(target.price?.[key as keyof QuotePrice])));
        const noteOnly = editing && !changed;
        const entries = !noteOnly || notes.trim() ? [...current.entries, {
          id: crypto.randomUUID(), at: now, body: (asking ? requestScope : notes).trim() || (priced ? "" : `Asked for a quote for ${item?.name || choice.name}.`),
          kind: noteOnly ? "note" as const : priced ? "reply" as const : "asked" as const,
          channel: noteOnly ? undefined : asking ? requestChannel : channel, price: noteOnly ? undefined : price, nimi: priced && reviewedDraft && !noteOnly, receivedBy: priced && !noteOnly ? receivedBy || undefined : undefined,
        }] : current.entries;
        return { ...current, vendor: vendor.trim(), phone: phone.trim(), email: email.trim(), entries, updatedAt: now,
          status: changed && target?.status !== "booked" && target?.status !== "shortlisted" ? undefined : current.status,
          restoredAt: changed && target && ["declined", "not-chosen", "closed", "archived", "expired", "inactive"].includes(target.status) ? now : current.restoredAt };
      };
      undo = target?.id.startsWith("sample-quote:")
        ? applyQuoteExampleAction(event,target,working=>saveQuoteWithItem(event,working.id,{...choice,itemId:choice.itemId===target.item?.id?working.item!.id:choice.itemId,budget:choice.budget.replaceAll(",","")},update,working))
        : saveQuoteWithItem(event,id,{...choice,budget:choice.budget.replaceAll(",","")},update,target);
      };
      if (newPrice) await withQuoteAttachment(newPrice, draft.file, save);
      else save();
      onSaved(assigning ? "Quote linked to the budget item." : target && priced ? "Quote updated." : priced ? "Quote added." : "Request recorded.", undo);
    } catch (problem) { setError(problem instanceof Error ? problem.message : "The quote couldn’t be saved."); }
    finally { setSaving(false); }
  }
  return <ServiceDialog title={title} description={assigning ? `Connect ${quote?.vendor}’s quote to this event’s budget.` : undefined}
    onClose={() => { if (!saving) onClose(); }} wide bodyClassName="overscroll-contain px-4 py-4 sm:px-6 [scrollbar-gutter:stable]"
    footer={<div className="flex flex-wrap justify-end gap-2">
      <Button type="button" variant="outline" disabled={saving} onClick={confirmation ? () => { setConfirmation(undefined); setError(""); } : onClose}>{confirmation ? "Back" : "Cancel"}</Button>
      {match && !confirmation && <Button type="submit" form={formId} value="separate" variant="outline" disabled={saving || reading}>Keep as a separate quote</Button>}
      <Button type="submit" form={formId} loading={saving} disabled={reading || !choice.itemId || (choice.itemId === "new" && !choice.service)}>{confirmation ? "Confirm price" : assigning ? "Link item" : editing ? "Save changes" : asking ? "Record request" : match ? "Update their quote" : "Save quote"}</Button>
    </div>}>
    <form id={formId} className="space-y-4" onSubmit={submit}>
      {confirmation ? <section className={section} aria-label="Price confirmation">
        <h3 className={sectionHeading}>Review the new price</h3>
        <p className="text-sm text-text-secondary">Save the new price from {confirmation.target.vendor} for {item?.name || choice.name}. The previous price will stay in the quote history.</p>
        <p className="flex flex-wrap items-center gap-3 text-sm"><s className="text-text-secondary">{formatBudgetMoney(confirmation.target.price!.amount, confirmation.target.price!.currency)}</s><strong>{formatBudgetMoney(confirmation.price.amount, confirmation.price.currency)}</strong></p>
      </section> : <fieldset className="min-w-0 space-y-4" disabled={reading || saving}>
      {adding && priced && <section className="flex min-w-0 flex-col gap-4 rounded-2xl border border-[#cfdcca] bg-[#f3f7ef] p-4 sm:p-5" aria-label="Review with Nimi" aria-busy={reading}>
        <header className="flex items-start gap-3">
          <span className="grid size-11 shrink-0 place-items-center rounded-full bg-[#e6eee3]"><Image src="/images/brand/nimi-character.webp" width={34} height={34} alt="" /></span>
          <div className="min-w-0">
            <h3 className="text-base font-semibold tracking-tight">Review with Nimi</h3>
            <p className="mt-1 text-sm leading-5 text-text-secondary">Upload a quote or paste the details. Nimi fills in what it can read for you to check before saving.</p>
          </div>
        </header>
        <div className="grid gap-3 sm:grid-cols-2 sm:gap-y-2">
          <FormField id={`${formId}-nimi-file`} label="Quote file" className="min-w-0 sm:row-span-2 sm:grid-rows-subgrid">
            <input id={`${formId}-nimi-file`} ref={uploadInput} type="file" tabIndex={-1} className="sr-only" accept=".pdf,.png,.jpg,.jpeg,.webp" onChange={event => {
              const file = event.currentTarget.files?.[0];
              event.currentTarget.value = "";
              if (file) void readFile(file);
            }} />
            <button type="button" disabled={reading} onClick={() => uploadInput.current?.click()} onDragOver={event => { event.preventDefault(); if (!reading) setDragging(true); }} onDragLeave={() => setDragging(false)}
              onDrop={event => {
                event.preventDefault();
                setDragging(false);
                if (reading) return;
                if (event.dataTransfer.files.length > 1) { setReadError("Choose one quote file at a time."); return; }
                const file = event.dataTransfer.files[0];
                if (file) void readFile(file);
              }}
              className={cn("flex min-h-28 w-full flex-col items-center justify-center rounded-[var(--radius-md)] border border-dashed px-3 py-3 text-center transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-primary disabled:cursor-wait", dragging ? "border-brand-primary bg-[#eaf5eb]" : "border-[#aabdae] bg-white hover:border-brand-primary hover:bg-[#f8fbf8]")}>
              <span className="pointer-events-none flex flex-col items-center gap-1.5">
                <UploadCloud className="size-5 text-brand-primary" aria-hidden="true" />
                <span className="text-sm font-semibold">{draft.file ? "Replace screenshot or PDF" : "Drop a screenshot or PDF here"}</span>
                <span className="text-sm text-text-secondary">or browse files</span>
              </span>
            </button>
          </FormField>
          <FormField id={`${formId}-nimi-notes`} label="Quote details or notes" optional className="min-w-0 sm:row-span-2 sm:grid-rows-subgrid">
            <textarea id={`${formId}-nimi-notes`} rows={3} maxLength={3000} placeholder="Paste the quote or add details in your own words" className={cn(fieldControlStyles, "min-h-28 resize-y py-2.5 text-base sm:text-sm")} value={pasted} onChange={event => setPasted(event.target.value)} />
          </FormField>
          <div className="flex flex-wrap items-center gap-2 sm:col-span-2">
            {draft.file && <p className="min-w-0 flex-1 break-words text-sm text-text-secondary">Attached · {draft.file.name}</p>}
            <Button type="button" variant="outline" size="sm" className="ml-auto" disabled={!pasted.trim()} onClick={() => documentText ? fillQuoteDetails(documentText, undefined, pasted) : fillQuoteDetails(pasted)}>Fill quote details</Button>
          </div>
        </div>
        <p role="status" className={reading || readResult ? "text-sm leading-5 text-brand-primary" : "sr-only"}>{reading ? "Reading the quote…" : readResult}</p>
        {readError && <p role="alert" className="text-sm leading-5 text-error">{readError}</p>}
      </section>}
      {!assigning && <section className={section} aria-label="Vendor details">
        <h3 className={sectionHeading}>Vendor details</h3>
        <div className="grid min-w-0 items-start gap-3 sm:grid-cols-2">
          <div className="min-w-0 sm:col-span-2"><Input autoComplete="organization" className={control} label="Vendor name" required maxLength={120} value={vendor} disabled={quote?.status === "booked"} onChange={e => setVendor(e.target.value)} /></div>
          <Input className={control} label="Phone or WhatsApp" type="tel" maxLength={30} placeholder="+234" value={phone} onChange={e => setPhone(e.target.value)} />
          <Input className={control} label="Email" type="email" value={email} maxLength={254} onChange={e => setEmail(e.target.value)} />
        </div>
      </section>}
      <section className={section} aria-label="Budget item">
        <h3 className={sectionHeading}>Budget item</h3>
        <div className="flex flex-wrap gap-2">
          <Button type="button" size="sm" variant={choice.itemId !== "new" ? "soft" : "outline"} leadingIcon={<BriefcaseBusiness className="size-4" aria-hidden="true" />}
            aria-pressed={choice.itemId !== "new"} disabled={!items.length || quote?.status === "booked"} onClick={() => setChoice({ ...choice, itemId: item?.id || "" })}>Existing item</Button>
          <Button type="button" size="sm" variant={choice.itemId === "new" ? "soft" : "outline"} leadingIcon={<FolderPlus className="size-4" aria-hidden="true" />}
            aria-pressed={choice.itemId === "new"} disabled={quote?.status === "booked"} onClick={() => setChoice({ ...choice, itemId: "new" })}>New item</Button>
        </div>
        {choice.itemId === "new" ? <>
          <QuoteServicePicker service={choice.service} onSelect={service => setChoice({ ...choice, service, groupName: quoteGroupForService(service), name: !choice.name || choice.name === choice.service ? service : choice.name })} />
          {choice.service && <div className="grid min-w-0 items-start gap-3 sm:grid-cols-2">
            <Input label="Item name" className={control} required maxLength={120} value={choice.name} onChange={e => setChoice({ ...choice, name: e.target.value })} />
            <Select label="Budget group" className={control} value={choice.groupName} options={[...new Set([...groups.map(group => group.name), ...budgetGroupNames])].map(value => ({ value, label: value }))} onValueChange={groupName => setChoice({ ...choice, groupName })} />
            <BudgetAmountInput label={`Planned budget (${currency})`} className={control} helperText="Optional. You can set the budget later." value={choice.budget} onChange={budget => setChoice({ ...choice, budget })} />
          </div>}
        </> : <>
          {quote?.status === "booked"
            ? <p className="rounded-lg border border-border-subtle bg-background-subtle px-3 py-2 text-sm">{item?.name ?? quote.item?.name ?? "Budget item unavailable"}</p>
            : <QuoteBudgetItemPicker items={items} groups={groups} value={choice.itemId} onSelect={itemId => setChoice({ ...choice, itemId })} />}
          {item && isBooked(item) && item.vendor && <p className="text-sm text-text-secondary">Booked with {item.vendor}</p>}
        </>}
      </section>
      {!assigning && <>
        {(adding || priced) && quote?.status !== "booked" && <section className={section} aria-label="Price and terms">
          <h3 className={sectionHeading}>Price and terms</h3>
          {adding && <div role="group" aria-label="Quote status" className="grid grid-cols-2 gap-2">
            <Button type="button" variant={waiting ? "outline" : "soft"} className="h-auto min-h-11 whitespace-normal px-2 text-sm sm:text-sm" aria-pressed={!waiting} onClick={() => { setWaiting(false); setError(""); }}>I have the quote</Button>
            <Button type="button" variant={waiting ? "soft" : "outline"} className="h-auto min-h-11 whitespace-normal px-2 text-sm sm:text-sm" aria-pressed={waiting} onClick={() => { setWaiting(true); setError(""); }}>Still waiting for it</Button>
          </div>}
          {asking ? <>
            <QuoteChannelPicker label="How you asked" value={requestChannel} channels={quoteChannels.filter(option => option !== "Other")} onChange={setRequestChannel} />
            <Textarea label="What you asked for" className="min-h-20 text-base sm:text-sm" rows={2} maxLength={3000} value={requestScope} onChange={event => setRequestScope(event.target.value)} />
          </> : <QuotePriceFields draft={draft} setDraft={next => {
            if (next.file !== draft.file) setDocumentText("");
            setDraft(next);
          }} currency={currency} budget={budget} />}
        </section>}
        {!asking && quote?.status !== "booked" && <section className={section} aria-label="Quote source">
          <div className="grid min-w-0 items-start gap-3">
            {(!editing || priced) && <QuoteChannelPicker label={priced ? "How it came in" : "How you asked"} value={channel}
              channels={priced ? undefined : quoteChannels.filter(option => option !== "Other")} onChange={setChannel} />}
            {priced && <div className="min-w-0 sm:max-w-xs"><Select label="Received by" className={control} value={receivedBy || "unspecified"} options={[{ value: "unspecified", label: "Unspecified" }, ...[...new Set([...team.map(member => member.name), receivedBy].filter(Boolean))].map(name => ({ value: name, label: name }))]} onValueChange={value => setReceivedBy(value === "unspecified" ? "" : value)} /></div>}
            <Textarea label={priced ? "Quote notes" : "What you asked for"} className="min-h-20 text-base sm:text-sm" rows={2} maxLength={3000} value={notes} onChange={e => setNotes(e.target.value)} />
          </div>
        </section>}
        {reviewedDraft && (candidatesForUpdate.length > 1 || match) && <div className="rounded-xl border border-[#cfdcca] bg-[#f3f7ef] p-4">
          {candidatesForUpdate.length > 1 && <p className="mt-3 text-sm text-text-secondary">There’s more than one quote from this vendor for this item. Open the right quote to add the new price to its history.</p>}
          {match && <div>
            <p className="text-sm font-semibold">Nimi found a new price</p>
            <p className="mt-1 text-sm leading-5 text-text-secondary">{match.vendor} quoted {formatBudgetMoney(budgetAmountValue(draft.amount), draft.currency)} for {item?.name}, previously {formatBudgetMoney(match.price!.amount, match.price!.currency)}. Review the details before saving.</p>
          </div>}
        </div>}
      </>}
      </fieldset>}
      {error && <p role="alert" className="text-sm text-error">{error}</p>}

    </form>
  </ServiceDialog>;
}
