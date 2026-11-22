import type { PlannerBankAccount, PlannerProfile } from "./planner-profile-types";
export function maskedAccountNumber(number: string) { return `•••• ${number.slice(-4)}`; }
export function defaultPaymentAccount(accounts: PlannerBankAccount[], currency: string) { const matching = accounts.filter(account => account.currency === currency); return matching.find(account => account.isDefault) || matching[0]; }
export function addPaymentAccount(profile: PlannerProfile, account: PlannerBankAccount) {
  if (!account.bank.trim() || !account.name.trim()) throw Error("Add the bank and account holder’s name.");
  if (account.currency === "NGN" ? !/^\d{10}$/.test(account.number) : !/^[A-Z0-9]{8,34}$/.test(account.number)) throw Error("Check the account number for this currency.");
  if (profile.accounts.some(item => item.currency === account.currency && item.bank === account.bank && item.number === account.number)) throw Error("This account is already saved.");
  const first = !profile.accounts.some(item => item.currency === account.currency);
  return { ...profile, accounts: [...profile.accounts, { ...account, bank: account.bank.trim(), name: account.name.trim(), verification: "pending" as const, isDefault: first || Boolean(account.isDefault) }].map(item => item.currency === account.currency && (first || account.isDefault) ? { ...item, isDefault: item.id === account.id } : item) };
}
export function setDefaultPaymentAccount(profile: PlannerProfile, id: string) {
  const selected = profile.accounts.find(account => account.id === id); if (!selected) throw Error("This account is no longer available.");
  return { ...profile, accounts: profile.accounts.map(account => account.currency === selected.currency ? { ...account, isDefault: account.id === id } : account) };
}
export function removePaymentAccount(profile: PlannerProfile, id: string) {
  const removed = profile.accounts.find(account => account.id === id), accounts = profile.accounts.filter(account => account.id !== id).map(account => ({ ...account }));
  if (removed?.isDefault && !accounts.some(account => account.currency === removed.currency && account.isDefault)) { const replacement = accounts.find(account => account.currency === removed.currency); if (replacement) replacement.isDefault = true; }
  return { ...profile, accounts, consultation: profile.consultation.bankAccountId === id ? { ...profile.consultation, bankAccountId: "" } : profile.consultation };
}
