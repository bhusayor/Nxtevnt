import type { PlannerBankAccount, PlannerProfile } from "./planner-profile-types";

export function maskedAccountNumber(number: string) {
  return `•••• ${number.slice(-4)}`;
}

export function defaultPaymentAccount(accounts: PlannerBankAccount[], currency: string) {
  const matching = accounts.filter(account => account.currency === currency && account.verification === "verified");
  return matching.find(account => account.isDefault) ?? matching[0];
}

function validatePaymentAccount(accounts: PlannerBankAccount[], account: PlannerBankAccount) {
  const bank = account.bank.trim().replace(/\s+/g, " ");
  const name = account.name.trim().replace(/\s+/g, " ");
  const number = account.number.replace(/\s+/g, "").toUpperCase();
  if (!bank || !name) throw new Error("Add the bank and account holder’s name.");
  if (account.currency === "NGN" ? !/^\d{10}$/.test(number) : !/^[A-Z0-9]{8,34}$/.test(number)) {
    throw new Error("Check the account number for this currency.");
  }
  if (accounts.some(item => item.id !== account.id
      && item.currency === account.currency
      && item.bank.trim().replace(/\s+/g, " ").toLowerCase() === bank.toLowerCase()
      && item.number.replace(/\s+/g, "").toUpperCase() === number)) {
    throw new Error("This account is already saved.");
  }
  return { ...account, bank, name, number };
}

export function addPaymentAccount(profile: PlannerProfile, account: PlannerBankAccount) {
  const valid = validatePaymentAccount(profile.accounts, account);
  if (profile.accounts.some(item => item.id === valid.id)) throw new Error("This account is already saved.");
  const saved = { ...valid, verification: "pending" as const, isDefault: false };
  const accounts = [...profile.accounts, saved].map(item => item.currency === valid.currency && saved.isDefault ? { ...item, isDefault: item.id === saved.id } : item);
  return { ...profile, accounts };
}

export function editPaymentAccount(profile: PlannerProfile, id: string, { bank, name, number }: Pick<PlannerBankAccount, "bank" | "name" | "number">) {
  const before = profile.accounts.find(account => account.id === id);
  if (!before) throw new Error("This account is no longer available.");
  const valid = validatePaymentAccount(profile.accounts, { ...before, bank, name, number });
  if (valid.bank === before.bank && valid.name === before.name && valid.number === before.number) return profile;
  const updated = { ...valid, verification: "pending" as const, isDefault: false };
  return { ...profile, accounts: profile.accounts.map(account => account.id === id ? updated : account) };
}

export function setDefaultPaymentAccount(profile: PlannerProfile, id: string) {
  const selected = profile.accounts.find(account => account.id === id);
  if (!selected) throw new Error("This account is no longer available.");
  if (selected.verification !== "verified") throw new Error("Verify this account before making it the default.");
  return { ...profile, accounts: profile.accounts.map(account => account.currency === selected.currency ? { ...account, isDefault: account.id === id } : account) };
}

export function removePaymentAccount(profile: PlannerProfile, id: string) {
  const removed = profile.accounts.find(account => account.id === id);
  const accounts = profile.accounts.filter(account => account.id !== id).map(account => ({ ...account }));
  if (removed && defaultPaymentAccount(profile.accounts, removed.currency)?.id === id
      && !accounts.some(account => account.currency === removed.currency && account.isDefault)) {
    const replacement = accounts.find(account => account.currency === removed.currency && account.verification === "verified")
;
    if (replacement) replacement.isDefault = true;
  }
  return { ...profile, accounts, consultation: profile.consultation.bankAccountId === id ? { ...profile.consultation, bankAccountId: "" } : profile.consultation };
}
