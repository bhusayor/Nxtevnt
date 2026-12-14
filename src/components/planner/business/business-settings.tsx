"use client";

import { useSearchParams } from "next/navigation";
import { useBusinessViewer } from "@/lib/planner-business-workspace";
import { CreditsPage } from "../credits-page";
import { BusinessEmpty, BusinessHeader, BusinessTabs } from "./business-ui";
import { PlannerRegionalSettings } from "./profile-plan-settings";
import { AccountSettings, PayAsYouPlan, VerificationSettings } from "./planner-account-settings";
import { PlannerProSettings } from "./planner-pro-settings";
import { PaymentAccounts } from "./payment-accounts";

const tabs = [
  { value: "account", label: "Account" },
  { value: "location", label: "Location & availability" },
  { value: "plan", label: "Plan" },
  { value: "go-pro", label: "Go Pro" },
  { value: "verification", label: "Verification" },
  { value: "wallet", label: "Wallet" },
  { value: "payment-accounts", label: "Payment accounts" },
] as const;

export function BusinessSettings() {
  const viewer = useBusinessViewer();
  const search = useSearchParams();
  const tab = tabs.find(item => item.value === search.get("tab"))?.value ?? "account";

  function setTab(value: string) {
    if (value === tab) return;
    const url = new URL(window.location.href);
    url.searchParams.delete("view");
    url.searchParams.delete("activity");
    if (value === "account") url.searchParams.delete("tab");
    else url.searchParams.set("tab", value);
    window.history.pushState(null, "", url);
  }

  if (viewer !== "owner") return <div className="mx-auto max-w-5xl space-y-5">
    <BusinessHeader title="Settings" description="Business account settings are managed by the owner." />
    <BusinessEmpty title="Your owner manages these settings" detail="Ask your business owner to update workspace defaults, billing or verification." />
  </div>;

  return <div className="mx-auto max-w-6xl space-y-6">
    <BusinessHeader title="Settings" description="Manage your planner account, defaults and billing." />
    <BusinessTabs value={tab} onChange={setTab} items={tabs} label="Settings tabs" />
    {tab === "account" && <AccountSettings />}
    {tab === "location" && <PlannerRegionalSettings />}
    {tab === "plan" && <PayAsYouPlan />}
    {tab === "go-pro" && <PlannerProSettings />}
    {tab === "verification" && <VerificationSettings />}
    {tab === "wallet" && <CreditsPage embedded />}
    {tab === "payment-accounts" && <PaymentAccounts />}
  </div>;
}
