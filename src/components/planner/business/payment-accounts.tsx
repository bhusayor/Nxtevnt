"use client";

import { useState, type FormEvent } from "react";
import { Check, CreditCard, Plus } from "@/components/ui/icons";
import { ActionMenu } from "@/components/ui/action-menu";
import { Button } from "@/components/ui/button";
import { DeleteConfirmation } from "@/components/ui/delete-confirmation";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { usePlannerProfile, updatePlannerProfile } from "@/lib/planner-business";
import { currencies } from "@/lib/planner-budget";
import { addPaymentAccount, defaultPaymentAccount, editPaymentAccount, maskedAccountNumber, removePaymentAccount, setDefaultPaymentAccount } from "@/lib/planner-payment-accounts";
import type { PlannerBankAccount, ProfileCurrency } from "@/lib/planner-profile-types";
import { cn } from "@/lib/utils/cn";
import { ServiceDialog } from "../guest-services/service-ui";
import { BusinessBadge, BusinessEmpty, businessPanel } from "./business-ui";

type AccountDraft = Pick<PlannerBankAccount, "bank" | "name" | "number" | "currency"> & { id?: string };

export function PaymentAccounts() {
  const profile = usePlannerProfile();
  const [draft, setDraft] = useState<AccountDraft | null>(null);
  const [remove, setRemove] = useState<PlannerBankAccount | null>(null);
  const [query, setQuery] = useState("");
  const [currency, setCurrency] = useState("all");
  const [status, setStatus] = useState("all");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const term = query.toLowerCase().trim();
  const rows = profile.accounts.filter(account =>
    `${account.bank} ${account.name} ${account.number.slice(-4)}`.toLowerCase().includes(term)
    && (currency === "all" || account.currency === currency)
    && (status === "all" || (account.verification === "verified" ? "verified" : "pending") === status));

  function openForm(account?: PlannerBankAccount) {
    setError("");
    setNotice("");
    setDraft(account ?? { bank: "", name: "", number: "", currency: profile.defaultCurrency ?? "NGN" });
  }

  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!draft) return;
    setError("");
    try {
      updatePlannerProfile(profile => draft.id
        ? editPaymentAccount(profile, draft.id, draft)
        : addPaymentAccount(profile, { ...draft, id: crypto.randomUUID(), verification: "pending" }));
      setNotice(draft.id ? "Payment account updated." : "Payment account added.");
      setDraft(null);
    } catch (problem) {
      setError(problem instanceof Error ? problem.message : "Couldn’t save this account.");
    }
  }

  function makeDefault(account: PlannerBankAccount) {
    setError("");
    setNotice("");
    try {
      updatePlannerProfile(current => setDefaultPaymentAccount(current, account.id));
      setNotice(`Default account for ${account.currency} updated.`);
    } catch (problem) {
      setError(problem instanceof Error ? problem.message : "Couldn’t change the default account.");
    }
  }

  return <section className="space-y-4" aria-labelledby="payment-account-settings">
    <header className="flex flex-wrap items-start justify-between gap-3">
      <div><h2 id="payment-account-settings" className="text-xl font-semibold">Payment accounts</h2><p className="mt-1 text-sm leading-6 text-text-secondary">Manage the accounts clients use to pay invoices. You can set one default for each currency.</p></div>
      <Button type="button" size="sm" leadingIcon={<Plus className="size-4" aria-hidden="true" />} onClick={() => openForm()}>Add account</Button>
    </header>
    {profile.accounts.length > 0 && <div className="flex flex-wrap gap-3">
      <div className="min-w-0 basis-full sm:flex-1"><Input aria-label="Search payment accounts" placeholder="Search bank, name or last four digits" value={query} onChange={event => setQuery(event.target.value)} /></div>
      <Select ariaLabel="Payment account currency" value={currency} onValueChange={setCurrency} options={[{ value: "all", label: "All currencies" }, ...currencies.map(item => ({ value: item.code, label: item.code }))]} />
      <Select ariaLabel="Payment account status" value={status} onValueChange={setStatus} options={[{ value: "all", label: "All statuses" }, { value: "verified", label: "Verified" }, { value: "pending", label: "Pending verification" }]} />
    </div>}
    {notice && <p role="status" className="text-sm font-medium text-brand-primary">{notice}</p>}
    {error && !draft && <p role="alert" className="text-sm text-error">{error}</p>}
    {rows.length ? <ul className={cn(businessPanel, "divide-y divide-border-subtle")}>
      {rows.map(account => {
        const isDefault = defaultPaymentAccount(profile.accounts, account.currency)?.id === account.id;
        return <li key={account.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-2 p-4 sm:grid-cols-[minmax(0,1fr)_minmax(11rem,.65fr)_auto] sm:p-5">
          <div className="flex min-w-0 items-center gap-3"><span className="grid size-10 shrink-0 place-items-center rounded-xl bg-brand-secondary text-brand-primary"><CreditCard className="size-5" aria-hidden="true" /></span><div className="min-w-0"><p className="break-words text-sm font-semibold">{account.bank} <span className="text-xs font-medium text-text-secondary">· {account.currency}</span></p><p className="mt-1 break-words text-xs text-text-secondary">{account.name} · {maskedAccountNumber(account.number)}</p></div></div>
          <div className="col-span-2 row-start-2 flex flex-wrap gap-1.5 sm:col-span-1 sm:row-start-1">
            <BusinessBadge tone={account.verification === "verified" ? "green" : "gold"}>{account.verification === "verified" ? "Verified" : "Pending verification"}</BusinessBadge>
            {isDefault && <BusinessBadge><Check className="mr-1 size-3" aria-hidden="true" />Default</BusinessBadge>}
          </div>
          <div className="col-start-2 row-start-1 justify-self-end sm:col-start-3">
            <ActionMenu label={`Actions for ${account.bank} ending ${account.number.slice(-4)}`} items={[
              { label: "Edit account", onSelect: () => openForm(account) },
              ...(!isDefault ? [{ label: "Make default", onSelect: () => makeDefault(account) }] : []),
              { label: "Remove account", destructive: true, onSelect: () => { setNotice(""); setError(""); setRemove(account); } },
            ]} />
          </div>
        </li>;
      })}
    </ul> : <BusinessEmpty title={profile.accounts.length ? "No matching accounts" : "Add the account your clients pay into"} detail={profile.accounts.length ? "Try another bank name or clear the filters." : "New accounts are saved as pending. Only a verified default account can appear on client invoices."} action={profile.accounts.length > 0 ? <Button variant="outline" size="sm" onClick={() => { setQuery(""); setCurrency("all"); setStatus("all"); }}>Clear filters</Button> : undefined} />}

    {draft && <ServiceDialog title={draft.id ? "Edit payment account" : "Add payment account"} description="Invoice payment details are shown after the default account is verified." onClose={() => { setDraft(null); setError(""); }}>
      <form onSubmit={save} className="space-y-4">
        {draft.id ? <p className="text-sm text-text-secondary">Currency <span className="ml-2 font-semibold text-text-primary">{draft.currency}</span></p> : <Select label="Currency" value={draft.currency} onValueChange={value => setDraft({ ...draft, currency: value as ProfileCurrency, number: "" })} options={currencies.map(item => ({ value: item.code, label: item.label }))} />}
        <Input label="Bank" required maxLength={100} value={draft.bank} onChange={event => setDraft({ ...draft, bank: event.target.value })} />
        <Input label="Account name" required maxLength={150} value={draft.name} onChange={event => setDraft({ ...draft, name: event.target.value })} />
        <Input label={draft.currency === "NGN" ? "Account number" : "Account number / IBAN"} required autoComplete="off" inputMode={draft.currency === "NGN" ? "numeric" : "text"} value={draft.number} maxLength={draft.currency === "NGN" ? 10 : 34} onChange={event => setDraft({ ...draft, number: event.target.value.replace(draft.currency === "NGN" ? /\D/g : /[^A-Z0-9]/gi, "").toUpperCase() })} />
        <p className="text-xs leading-5 text-text-secondary">{draft.id ? "Changing bank details requires verification again." : "New accounts are saved as pending verification."}</p>
        {error && <p role="alert" className="text-sm text-error">{error}</p>}
        <div className="flex flex-wrap justify-end gap-2"><Button type="button" variant="outline" onClick={() => { setDraft(null); setError(""); }}>Cancel</Button><Button type="submit">Save account</Button></div>
      </form>
    </ServiceDialog>}
    <DeleteConfirmation open={Boolean(remove)} onOpenChange={open => { if (!open) setRemove(null); }} title="Remove payment account?" confirmLabel="Remove account" description={remove ? `Remove ${remove.bank} ending in ${remove.number.slice(-4)} from your payment accounts?` : ""} onConfirm={() => {
      if (!remove) return false;
      updatePlannerProfile(current => removePaymentAccount(current, remove.id));
      setNotice("Payment account removed.");
    }} />
  </section>;
}
