"use client";

import { useEffect, useRef, type CSSProperties } from "react";
import { useSearchParams } from "next/navigation";
import { CreditCard, Crown, FileStack, LockSimple, ShieldCheck, Star, UserRound, Wallet } from "@/components/ui/icons";
import { useBrowserReady } from "@/lib/planner-events";
import { useBusinessViewer } from "@/lib/planner-business-workspace";
import { cn } from "@/lib/utils/cn";
import { CreditsPage } from "../credits-page";
import { BusinessEmpty, BusinessHeader } from "./business-ui";
import { AccountSettings } from "./planner-account-settings";
import { VerificationWorkspace } from "../verification/verification-workspace";
import { PlannerProSettings } from "./planner-pro-settings";
import { PaymentAccounts } from "./payment-accounts";
import { BusinessTemplates } from "./business-templates";
import { SecuritySettings } from "./security-settings";
import { NimiPreferenceSettings } from "./planner-preference-settings";

const tabs = [
  { value: "account", label: "Account", icon: UserRound },
  { value: "security", label: "Sign-in & security", icon: LockSimple },
  { value: "verification", label: "Verification", icon: ShieldCheck },
  { value: "go-pro", label: "Go Pro", icon: Crown },
  { value: "wallet", label: "NXTEVNT wallet", icon: Wallet },
  { value: "payment-accounts", label: "Payment accounts", icon: CreditCard },
  { value: "templates", label: "Templates", icon: FileStack },
  { value: "nimi", label: "Nimi preferences", icon: Star },
] as const;

export function BusinessSettings() {
  const tabsRef = useRef<HTMLDivElement>(null);
  const ready = useBrowserReady();
  const viewer = useBusinessViewer();
  const search = useSearchParams();
  const requested = search.get("tab");
  const selection = requested === "plan" ? "wallet" : requested === "sign-in-security" ? "security" : requested === "nimi-preferences" ? "nimi" : requested;
  const tab = tabs.find(item => item.value === selection)?.value ?? "account";
  useEffect(() => { if (ready && requested === "location") document.getElementById("settings-region")?.scrollIntoView({ block: "start" }); }, [ready, requested]);

  useEffect(() => {
    const nav=tabsRef.current;
    if(!nav)return;
    const reveal=()=>{const active=nav.querySelector<HTMLElement>('[aria-selected="true"]');if(active&&nav.scrollWidth>nav.clientWidth)nav.scrollTo({left:active.offsetLeft-nav.offsetLeft-(nav.clientWidth-active.clientWidth)/2,behavior:"instant"});};
    reveal();const observer=new ResizeObserver(reveal);observer.observe(nav);return()=>observer.disconnect();
  },[ready,tab,viewer]);

  function setTab(value: string) {
    if (value === tab) return;
    const url = new URL(window.location.href);
    url.hash = "";
    for (const key of ["view", "activity", "template", "nimi-section"]) url.searchParams.delete(key);
    if (value === "account") url.searchParams.delete("tab");
    else url.searchParams.set("tab", value);
    window.history.pushState(null, "", url);
  }

  if (!ready) return <div role="status" aria-label="Loading settings" className="h-72 animate-pulse rounded-2xl bg-white" />;

  if (viewer !== "owner") return <div className="mx-auto max-w-5xl space-y-5">
    <BusinessHeader title="Settings" description="Business account settings are managed by the owner." />
    <BusinessEmpty title="Your owner manages these settings" detail="Ask your business owner to update workspace defaults, billing or verification." />
  </div>;

  return <div style={{"--switch-height":"24px","--switch-width":"42px","--switch-thumb":"18px","--switch-off":"3px","--switch-on":"21px"} as CSSProperties} className="mx-auto min-w-0 max-w-6xl space-y-6">
    <BusinessHeader title="Settings" description="Your account, your plan, your money." />
    <div ref={tabsRef} role="tablist" aria-label="Settings tabs" className="flex w-full min-w-0 gap-0.5 overflow-x-auto rounded-xl border border-border-subtle bg-[#f2f4f3] p-1">
      {tabs.map((item, index) => <button key={item.value} id={`settings-tab-${item.value}`} type="button" role="tab" aria-selected={tab === item.value} aria-controls="settings-content" tabIndex={tab === item.value ? 0 : -1}
        onClick={event => { setTab(item.value); event.currentTarget.scrollIntoView({ block: "nearest", inline: "nearest" }); }}
        onKeyDown={event => { const next = event.key === "ArrowRight" ? (index + 1) % tabs.length : event.key === "ArrowLeft" ? (index + tabs.length - 1) % tabs.length : event.key === "Home" ? 0 : event.key === "End" ? tabs.length - 1 : undefined; if (next !== undefined) { event.preventDefault(); setTab(tabs[next].value); document.getElementById(`settings-tab-${tabs[next].value}`)?.focus(); } }}
        className={cn("inline-flex min-h-11 shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg border px-1.5 py-2 text-sm font-medium focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-brand-primary", tab === item.value ? "border-[#dce5df] bg-white font-semibold text-brand-primary shadow-sm" : "border-transparent text-text-secondary hover:bg-white/70 hover:text-brand-primary")}><item.icon className="size-4 shrink-0" aria-hidden="true" />{item.label}</button>)}
    </div>
    <div id="settings-content" role="tabpanel" aria-labelledby={`settings-tab-${tab}`}>
      {tab === "account" && <AccountSettings />}
      {tab === "security" && <SecuritySettings />}
      {tab === "go-pro" && <PlannerProSettings />}
      {tab === "verification" && <VerificationWorkspace embedded fromSettings />}
      {tab === "wallet" && <CreditsPage embedded />}
      {tab === "payment-accounts" && <PaymentAccounts />}
      {tab === "templates" && <BusinessTemplates embedded />}
      {tab === "nimi" && <NimiPreferenceSettings />}
    </div>
  </div>;
}
