import Link from "next/link";
import type { PlannerBankAccount } from "@/lib/planner-profile-types";
import { defaultPaymentAccount, maskedAccountNumber } from "@/lib/planner-payment-accounts";
export function InvoicePaymentDetails({ accounts, currency, client = false }: { accounts: PlannerBankAccount[]; currency: string; client?: boolean }) {
  const account = defaultPaymentAccount(accounts, currency);
  if (client && account?.verification !== "verified") return <p className="text-xs leading-6 text-text-secondary">Your planner will confirm payment details with you.</p>;
  return <section className="rounded-xl border border-border-subtle p-4"><h3 className="text-xs font-semibold">Payment account · {currency}</h3>{account ? <><p className="mt-2 text-xs text-text-secondary">{account.bank} · {account.name}</p><p className="mt-1 font-mono text-sm">{client ? account.number : maskedAccountNumber(account.number)}</p>{!client && <p className="mt-2 text-[10px] text-text-tertiary">{account.verification === "verified" ? "Verified default account" : "Pending verification · bank details stay off the client invoice until verified"}</p>}</> : <p className="mt-2 text-xs text-text-tertiary">No payment account saved for this currency.</p>}{!client && <Link href="/planner/settings?tab=payment-accounts" className="mt-3 inline-flex text-xs font-semibold text-brand-primary">Manage payment accounts →</Link>}</section>;
}
