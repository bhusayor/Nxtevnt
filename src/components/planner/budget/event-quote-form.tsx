"use client";

import { useId, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { SearchInput } from "@/components/ui/search-input";
import { Textarea } from "@/components/ui/textarea";
import { BriefcaseBusiness, FileText, FolderPlus, Star, Upload } from "@/components/ui/icons";
import { deleteBudgetAttachments, saveBudgetAttachments, validateBudgetAttachment } from "@/lib/budget-attachments";
import { budgetGroupNames, currencies, formatBudgetMoney, isBooked, type BudgetAttachment, type BudgetGroup, type BudgetItem } from "@/lib/planner-budget";
import { saveQuoteWithItem, validateQuotePrice } from "@/lib/event-quote-store";
import { quoteGroupForService, type QuoteItemChoice } from "@/lib/quote-budget-item";
import { isArchivedQuote, quoteChannels, quoteValue, readQuoteDraft, type EventQuote, type QuoteChannel, type QuotePrice } from "@/lib/event-quotes";
import { type PlannerEvent } from "@/lib/planner-events";
import { usePlannerTeam } from "@/lib/planner-team";
import { EventDatePicker } from "../event-date-time-fields";
import { ServiceDialog } from "../guest-services/service-ui";
import { BudgetAmountInput, budgetAmountValue, formatBudgetAmountInput } from "./budget-amount-input";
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
    {(previous || budget) && <div className="flex min-h-5 flex-wrap gap-x-3 gap-y-1 text-xs leading-5 text-text-secondary">
      {previous && <p>Previous price <strong>{formatBudgetMoney(previous.amount, previous.currency)}</strong></p>}
      {budget ? <p aria-live="polite" className={variance && variance > 0 ? "font-semibold text-[#905519]" : "font-semibold text-brand-primary"}>
        {variance === undefined ? "Enter an amount to compare with the budget." : variance === 0 ? "Matches the item budget" : `${formatBudgetMoney(Math.abs(variance), currency)} ${variance > 0 ? "over" : "under"} budget`}
      </p> : null}
    </div>}
    {draft.currency !== currency && <div className="rounded-xl border border-border-subtle bg-[#f7f9f5] p-3">
      <Input label={`Conversion rate to ${currency}`} className={control} type="number" min="0.00000001" step="any" value={draft.rate} onChange={e => set({ rate: e.target.value })} placeholder={`1 ${draft.currency} = … ${currency}`} />
      <p className="mt-2 text-xs leading-5 text-text-secondary">{amount !== undefined ? `Converted total ${formatBudgetMoney(amount, currency)}.` : "Enter a rate to compare this quote with the event budget."}</p>
    </div>}
    <div className="grid min-w-0 items-start gap-3 sm:grid-cols-2">
      <div className="min-w-0">
        <EventDatePicker id={validityId} label="Valid until" allowPast layer="z-[80]" triggerClassName={`${control} min-h-11`} value={draft.validUntil} onChange={validUntil => set({ validUntil })} />
        {draft.validUntil && <button type="button" className="mt-1 text-xs text-text-secondary underline-offset-4 hover:underline" onClick={() => set({ validUntil: "" })}>Clear date</button>}
      </div>
      <div className="grid min-w-0 items-start grid-cols-[minmax(0,1fr)_5rem] gap-2 sm:grid-cols-[minmax(0,1fr)_5.75rem]">
        <BudgetAmountInput label="Deposit" className={control} value={draft.deposit} onChange={deposit => set({ deposit })} />
        <Select label="Unit" className={control} value={draft.depositUnit} options={[{ value: "amount", label: draft.currency }, { value: "percent", label: "%" }]} onValueChange={value => set({ depositUnit: value === "percent" ? "percent" : "amount" })} />
      </div>
    </div>
    <Textarea label="What’s included" className="min-h-20 text-base sm:text-sm" rows={2} maxLength={3000} value={draft.includes} onChange={e => set({ includes: e.target.value })} />
    <div className="rounded-xl border border-dashed border-border-default p-3">
      <label className="flex flex-wrap items-center gap-2 text-xs font-semibold"><FileText className="size-4 text-brand-primary" /> Quote file<input type="file" aria-label="Quote file" accept=".pdf,.png,.jpg,.jpeg,.webp,.gif,.doc,.docx,.xls,.xlsx,.xlsm,.csv,.txt" className="max-w-full text-xs font-normal" onChange={e => set({ file: e.target.files?.[0] })} /></label>
      {draft.file ? <p className="mt-2 break-words text-xs text-text-secondary">Attached for saving · {draft.file.name}</p> : draft.attachments?.map(file => <p className="mt-2 break-words text-xs text-text-secondary" key={file.id}>{file.name}</p>)}
    </div>
  </div>;
}

type FormMode = "received" | "waiting" | "edit" | "assign";
export function EventQuoteForm({ event, groups, items, quotes, vendorNames, mode, quote, initialItem, onClose, onSaved }: {
  event: PlannerEvent; groups: BudgetGroup[]; items: BudgetItem[]; quotes: EventQuote[];
  vendorNames: string[]; mode: FormMode; quote?: EventQuote; initialItem?: string; onClose: () => void; onSaved: (message: string, undo?: () => void) => void;
}) {
  const currency = event.currency || "NGN";
  const formId = useId();
  const defaultGroup = groups[0]?.name ?? budgetGroupNames[0];
  const [choice, setChoice] = useState<QuoteItemChoice>({ itemId: quote?.item?.id || initialItem || (items.length ? "" : "new"), name: "", service: "", groupName: defaultGroup, budget: "" });
  const [search, setSearch] = useState("");
  const team = usePlannerTeam();
  const [vendor, setVendor] = useState(quote?.vendor ?? "");
  const [phone, setPhone] = useState(quote?.phone ?? "");
  const [email, setEmail] = useState(quote?.email ?? "");
  const [receivedBy, setReceivedBy] = useState(quote?.entries.findLast(entry => entry.kind === "reply" && entry.receivedBy)?.receivedBy ?? "");
  const [channel, setChannel] = useState<QuoteChannel>(quote?.channel ?? "WhatsApp");
  const [notes, setNotes] = useState("");
  const [draft, setDraft] = useState(() => priceDraft(currency, quote?.price));
  const [nimi, setNimi] = useState(false);
  const [pasted, setPasted] = useState("");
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
  const priced = mode === "received" || (editing && Boolean(quote?.price));
  const matches = reviewedDraft && mode === "received" && item && vendor.trim() && budgetAmountValue(draft.amount) > 0
    ? quotes.filter(row => row.item?.id === item.id && row.price && row.status !== "booked"
      && row.vendor.trim().toLowerCase() === vendor.trim().toLowerCase())
    : [];
  const activeMatches = matches.filter(row => !isArchivedQuote(row));
  const candidatesForUpdate = activeMatches.length ? activeMatches : matches;
  const earlier = candidatesForUpdate.length === 1 ? candidatesForUpdate[0] : undefined;
  const match = earlier?.price && (earlier.price.currency !== draft.currency || earlier.price.amount !== budgetAmountValue(draft.amount)) ? earlier : undefined;

  const candidates = items.filter(row => row.status !== "cancelled" && (row === item || `${row.name} ${groups.find(group => group.id === row.groupId)?.name || ""}`.toLowerCase().includes(search.trim().toLowerCase()))).toSorted((a, b) => Number(isBooked(a)) - Number(isBooked(b)) || a.name.localeCompare(b.name));
  const title = { received: "Add quote", waiting: "I asked for a quote", edit: "Edit quote", assign: "Link a budget item" }[mode];

  function fillQuoteDetails(text: string, file?: File) {
    const details = readQuoteDraft(text, [...vendorNames, ...quotes.map(row => row.vendor)]);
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
    if (details.changes) setNotes(details.changes.slice(0, 3000));
    setReviewedDraft(Boolean(details.amount));
    setReadResult(details.amount && details.vendor ? "Vendor and amount filled. Check the details before saving."
      : details.amount ? "Amount filled. Check the currency and enter the vendor name."
      : details.vendor ? "Vendor filled. Enter the quoted amount in Price and terms."
      : "Enter the vendor and amount in the form below.");
    setReadError("");
  }

  async function readFile(file: File) {
    setReadResult("");
    const invalid = validateBudgetAttachment(file);
    if (invalid) { setReadError(invalid); return; }
    setReadError("");
    setReading(true);
    try {
      const { readQuoteDocument } = await import("@/lib/quote-document");
      fillQuoteDetails(await readQuoteDocument(file), file);
    } catch (problem) {
      setDraft(previous => ({ ...previous, file }));
      const message = problem instanceof Error ? problem.message : "";
      setReadError(message.startsWith("Use a PDF of up to") ? message : "Nimi couldn’t read this file. It’s attached, so you can enter the details below.");
    } finally { setReading(false); }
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
      const save = (price?: QuotePrice) => { undo = saveQuoteWithItem(event, id, { ...choice, budget: choice.budget.replaceAll(",", "") }, current => {
        if (assigning) return { ...current, updatedAt: now };
        const changed = price && (!target?.price || channel !== target.channel || (receivedBy && receivedBy !== target.entries.findLast(entry => entry.kind === "reply")?.receivedBy) || [
          "amount", "currency", "validUntil", "deposit", "depositUnit", "includes", "rate", "rateCurrency", "attachments",
        ].some(key => JSON.stringify(price[key as keyof QuotePrice]) !== JSON.stringify(target.price?.[key as keyof QuotePrice])));
        const noteOnly = editing && !changed;
        const entries = !noteOnly || notes.trim() ? [...current.entries, {
          id: crypto.randomUUID(), at: now, body: notes.trim() || (priced ? "" : `Asked for a quote for ${item?.name || choice.name}.`),
          kind: noteOnly ? "note" as const : priced ? "reply" as const : "asked" as const,
          channel: noteOnly ? undefined : channel, price: noteOnly ? undefined : price, nimi: reviewedDraft && !noteOnly, receivedBy: priced && !noteOnly ? receivedBy || undefined : undefined,
        }] : current.entries;
        return { ...current, vendor: vendor.trim(), phone: phone.trim(), email: email.trim(), entries, updatedAt: now,
          status: changed && target?.status !== "booked" && target?.status !== "shortlisted" ? undefined : current.status,
          restoredAt: changed && target && ["declined", "not-chosen", "closed", "archived", "expired", "inactive"].includes(target.status) ? now : current.restoredAt };
      }, target); };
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
      <Button type="submit" form={formId} loading={saving} disabled={reading || !choice.itemId || (choice.itemId === "new" && !choice.service)}>{confirmation ? "Confirm price" : assigning ? "Link item" : editing ? "Save changes" : mode === "waiting" ? "Record request" : match ? "Update their quote" : "Save quote"}</Button>
    </div>}>
    <form id={formId} className="space-y-4" onSubmit={submit}>
      {confirmation ? <section className={section} aria-label="Price confirmation">
        <h3 className={sectionHeading}>Review the new price</h3>
        <p className="text-sm text-text-secondary">Save the new price from {confirmation.target.vendor} for {item?.name || choice.name}. The previous price will stay in the quote history.</p>
        <p className="flex flex-wrap items-center gap-3 text-sm"><s className="text-text-secondary">{formatBudgetMoney(confirmation.target.price!.amount, confirmation.target.price!.currency)}</s><strong>{formatBudgetMoney(confirmation.price.amount, confirmation.price.currency)}</strong></p>
      </section> : <fieldset className="min-w-0 space-y-4" disabled={reading || saving}>
      {mode === "received" && <section className="min-w-0 space-y-3 rounded-xl border border-[#cfdcca] bg-[#f3f7ef] p-3.5 sm:p-4" aria-label="Review with Nimi" aria-busy={reading}>
        <Button type="button" size="sm" variant="ghost" className="px-0" leadingIcon={<Star className="size-4" aria-hidden="true" />} aria-expanded={nimi} onClick={() => setNimi(!nimi)}>Review with Nimi</Button>
        {nimi && <>
          <p className="text-xs leading-5 text-text-secondary">Attach a PDF or screenshot, or paste the quote. Nimi fills in the details it can read for you to check.</p>
          <label className="flex flex-wrap items-center gap-2 rounded-lg border border-dashed border-border-default bg-white p-3 text-xs font-semibold"><Upload className="size-4 text-brand-primary" aria-hidden="true" /> Quote document <input type="file" aria-label="Read a quote file with Nimi" className="max-w-full text-xs font-normal" accept=".pdf,.png,.jpg,.jpeg,.webp" onChange={e => {
            const file = e.currentTarget.files?.[0];
            e.currentTarget.value = "";
            if (file) void readFile(file);
          }} /></label>
          <Textarea label="Paste quote details" rows={3} maxLength={3000} placeholder={"Vendor: Lens & Light Studio\nNew price: ₦420,000\nWhat changed: No album"} value={pasted} onChange={e => setPasted(e.target.value)} />
          <Button type="button" variant="outline" size="sm" disabled={!pasted.trim()} onClick={() => fillQuoteDetails(pasted)}>Fill quote details</Button>
        </>}
        <p role="status" className={reading || readResult ? "text-xs leading-5 text-brand-primary" : "sr-only"}>{reading ? "Reading the quote…" : readResult}</p>
        {readError && <p role="alert" className="text-xs leading-5 text-error">{readError}</p>}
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
          {!!items.length && quote?.status !== "booked" && <SearchInput aria-label="Search budget items" placeholder="Search budget items or groups" className={control} value={search} onChange={e => setSearch(e.target.value)} onClear={() => setSearch("")} />}
          <Select label="Select budget item" className={control} placeholder="Choose an item" required disabled={quote?.status === "booked"} value={choice.itemId} options={candidates.map(row => ({
            value: row.id, label: `${row.name} · ${row.budgeted > 0 ? formatBudgetMoney(row.budgeted, currency) : "No budget set"}${isBooked(row) ? " · Booked" : ""}`,
          }))} onValueChange={itemId => setChoice({ ...choice, itemId })} />
          {!candidates.length && <p className="text-xs text-text-secondary">No matching budget items.</p>}
          {item && <p className="text-xs text-text-secondary">{priced ? "Edit the planned amount in Budget." : `Planned budget ${item.budgeted ? formatBudgetMoney(item.budgeted, currency) : "not set"}`}{isBooked(item) && item.vendor ? ` · Booked with ${item.vendor}` : ""}</p>}
        </>}
      </section>
      {!assigning && <>
        {priced && quote?.status !== "booked" && <section className={section} aria-label="Quote details">
          <h3 className={sectionHeading}>Price and terms</h3>
          <QuotePriceFields draft={draft} setDraft={setDraft} currency={currency} budget={budget} />
        </section>}
        {quote?.status !== "booked" && <section className={section} aria-label="Quote source">
          <div className="grid min-w-0 items-start gap-3">
            {(!editing || priced) && <QuoteChannelPicker label={priced ? "How it came in" : "How you asked"} value={channel}
              channels={priced ? undefined : quoteChannels.filter(option => option !== "Other")} onChange={setChannel} />}
            {priced && <div className="min-w-0 sm:max-w-xs"><Select label="Received by" className={control} value={receivedBy || "unspecified"} options={[{ value: "unspecified", label: "Unspecified" }, ...[...new Set([...team.map(member => member.name), receivedBy].filter(Boolean))].map(name => ({ value: name, label: name }))]} onValueChange={value => setReceivedBy(value === "unspecified" ? "" : value)} /></div>}
            <Textarea label={priced ? "Quote notes" : "What you asked for"} className="min-h-20 text-base sm:text-sm" rows={2} maxLength={3000} value={notes} onChange={e => setNotes(e.target.value)} />
          </div>
        </section>}
        {reviewedDraft && (candidatesForUpdate.length > 1 || match) && <div className="rounded-xl border border-[#cfdcca] bg-[#f3f7ef] p-4">
          {candidatesForUpdate.length > 1 && <p className="mt-3 text-xs text-text-secondary">There’s more than one quote from this vendor for this item. Open the right quote to add the new price to its history.</p>}
          {match && <div>
            <p className="text-sm font-semibold">Nimi found a new price</p>
            <p className="mt-1 text-xs leading-5 text-text-secondary">{match.vendor} quoted {formatBudgetMoney(budgetAmountValue(draft.amount), draft.currency)} for {item?.name}, previously {formatBudgetMoney(match.price!.amount, match.price!.currency)}. Review the details before saving.</p>
          </div>}
        </div>}
      </>}
      </fieldset>}
      {error && <p role="alert" className="text-sm text-error">{error}</p>}

    </form>
  </ServiceDialog>;
}
