"use client";

import { useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import { Check, Circle, ShieldCheck, X } from "@/components/ui/icons";
import { Button } from "@/components/ui/button";
import { usePlannerVerified } from "@/lib/planner-business";
import { useVerificationProgress } from "@/lib/planner-verification";

const dismissedKey = "nxtevnt.overview.verification-dismissed";
function subscribe(update: () => void) {
  window.addEventListener("nxtevnt:verification-banner-dismissed", update);
  window.addEventListener("storage", update);
  return () => { window.removeEventListener("nxtevnt:verification-banner-dismissed", update); window.removeEventListener("storage", update); };
}
function readDismissed() { try { return window.sessionStorage.getItem(dismissedKey) === "true"; } catch { return false; } }

export function VerificationPrompt() {
  const router = useRouter();
  const verified = usePlannerVerified();
  const steps = useVerificationProgress(verified);
  const dismissed = useSyncExternalStore(subscribe, readDismissed, () => false);
  const completed = steps.filter(step => step.done).length;
  if (verified || dismissed) return null;
  return <section aria-labelledby="verification-title" className="rounded-xl border border-[#dce6df] bg-white px-4 py-2.5">
    <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
      <ShieldCheck className="size-5 shrink-0 text-brand-primary" />
      <div className="mr-auto flex items-baseline gap-2"><h2 id="verification-title" className="whitespace-nowrap text-sm font-semibold">Get verified</h2><p className="whitespace-nowrap text-xs text-text-secondary">{completed} of 4 steps complete</p></div>
      <ul aria-label="Verification steps" className="order-3 flex w-full flex-wrap items-center gap-x-4 gap-y-2 xl:order-none xl:w-auto">{steps.map(step => { const Icon = step.done ? Check : Circle; return <li key={step.label} className="inline-flex items-center gap-1.5 text-xs text-text-secondary"><Icon aria-hidden="true" className={step.done ? "size-4 rounded-full bg-[#2c9062] p-0.5 text-white" : "size-4 text-[#b7c2ba]"} /><span>{step.label}</span><span className="sr-only">{step.done ? "complete" : "incomplete"}</span></li>; })}</ul>
      <Button type="button" size="sm" leadingIcon={<ShieldCheck className="size-4" />} onClick={() => router.push("/planner/settings?tab=verification")}>Complete verification</Button>
      <button type="button" aria-label="Dismiss verification banner" className="flex size-9 shrink-0 items-center justify-center rounded-lg text-text-secondary hover:bg-background-subtle" onClick={() => { try { window.sessionStorage.setItem(dismissedKey, "true"); window.dispatchEvent(new Event("nxtevnt:verification-banner-dismissed")); } catch { /* The banner remains available when session storage is restricted. */ } }}><X className="size-4" /></button>
    </div>
    <div role="progressbar" aria-label="Verification completion" aria-valuemin={0} aria-valuemax={4} aria-valuenow={completed} className="mt-2 h-1 overflow-hidden rounded-full bg-[#edf0ee]"><span className="block h-full rounded-full bg-brand-primary" style={{ width: `${completed * 25}%` }} /></div>
  </section>;
}
