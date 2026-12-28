"use client";

import { useState } from "react";
import { cn } from "@/lib/utils/cn";
import { useVerificationProgress } from "@/lib/planner-verification";
import { Eye, MessageSquareText, ShieldCheck } from "@/components/ui/icons";
import { OverviewMetricCard } from "@/components/planner/overview-metric-card";
import { usePlannerInquiries, useProfileMetrics, usePlannerVerified, usePlannerProfile } from "@/lib/planner-business";

export function ProfilePerformance({ onFinishProfile }: { onFinishProfile?: () => void }) {
  const profile = usePlannerProfile();
  const verified = usePlannerVerified();
  const fields = [profile.about, profile.location, profile.email || profile.phone, profile.specialties.length, profile.banner, profile.logo];
  const filled = fields.filter(Boolean).length;
  const [period, setPeriod] = useState("30");
  const verification = useVerificationProgress(usePlannerVerified());
  const records = useProfileMetrics();
  const inquiries = usePlannerInquiries();
  const now = new Date();
  const days = new Date(now);
  days.setDate(days.getDate() - 30);
  function monthsAgo(months: number) {
    const date = new Date(now);
    date.setDate(1);
    date.setMonth(date.getMonth() - months);
    date.setDate(Math.min(now.getDate(), new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate()));
    return date.getTime();
  }
  function isWithin(value: string, start: number) {
    const timestamp = Date.parse(value);
    return timestamp >= start && timestamp <= now.getTime();
  }
  const views = records.filter(metric => metric.type === "view");
  const start = period === "30" ? days.getTime() : monthsAgo(Number(period));
  const periodLabel = period === "30" ? "Last 30 days" : `Last ${period} months`;
  return <section aria-labelledby="profile-performance-title" className="space-y-4">
    <h2 id="profile-performance-title" className="sr-only">Profile performance</h2>
    <div role="group" aria-label="Profile performance period" className="inline-flex rounded-xl bg-background-subtle p-1">{[{value:"30",label:"30 days"},{value:"3",label:"3 months"},{value:"12",label:"12 months"}].map(option => <button type="button" key={option.value} aria-pressed={period === option.value} onClick={() => setPeriod(option.value)} className={cn("min-h-10 rounded-lg px-4 text-sm font-medium",period === option.value ? "bg-brand-primary text-white" : "text-text-secondary hover:bg-white")}>{option.label}</button>)}</div>
    <div className="grid gap-3 sm:grid-cols-3">
      <OverviewMetricCard label="Page views" detail={periodLabel} value={views.filter(metric => isWithin(metric.at, start)).length} icon={Eye} tone="blue" />
      <OverviewMetricCard label="Enquiries from your page" detail="View client enquiries" value={inquiries.filter(inquiry => inquiry.receivedVia === "NXTEVNT profile" && isWithin(inquiry.createdAt, start)).length} icon={MessageSquareText} tone="sage" href="/planner/inquiries" />
      {verified ? <OverviewMetricCard label="Get found" detail="Finish your profile" value={`${filled} of ${fields.length}`} progress={{value:filled / fields.length * 100,label:"Profile completed"}} icon={Eye} tone="amber" onClick={onFinishProfile} /> : <OverviewMetricCard label="Get verified" detail="Finish verification" value={`${verification.filter(step=>step.done).length} of ${verification.length}`} progress={{value:verification.filter(step=>step.done).length / verification.length * 100,label:"Verification completed"}} icon={ShieldCheck} tone="amber" href="/planner/settings?tab=verification" />}
    </div>
  </section>;
}
