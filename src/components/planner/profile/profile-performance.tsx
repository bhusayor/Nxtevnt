"use client";

import { useState } from "react";
import { Select } from "@/components/ui/select";
import { useVerificationProgress } from "@/lib/planner-verification";
import { Eye, MessageSquareText, ShieldCheck } from "@/components/ui/icons";
import { OverviewMetricCard } from "@/components/planner/overview-metric-card";
import { usePlannerInquiries, useProfileMetrics, usePlannerVerified } from "@/lib/planner-business";

export function ProfilePerformance() {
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
    <div><h2 id="profile-performance-title" className="text-lg font-semibold">Profile performance</h2><p className="mt-1 text-sm text-text-secondary">See how many people find your page and get in touch.</p></div>
    <div className="max-w-48"><Select ariaLabel="Profile performance period" value={period} onValueChange={setPeriod} options={[{value:"30",label:"Last 30 days"},{value:"3",label:"Last 3 months"},{value:"12",label:"Last 12 months"}]} /></div>
    <div className="grid gap-3 sm:grid-cols-3">
      <OverviewMetricCard label="Page views" detail={periodLabel} value={views.filter(metric => isWithin(metric.at, start)).length} icon={Eye} tone="blue" />
      <OverviewMetricCard label="Enquiries from your page" detail="View client enquiries" value={inquiries.filter(inquiry => inquiry.receivedVia === "NXTEVNT profile" && isWithin(inquiry.createdAt, start)).length} icon={MessageSquareText} tone="sage" href="/planner/inquiries" />
      <OverviewMetricCard label="Get verified" detail="Finish verification" value={`${verification.filter(step=>step.done).length} of ${verification.length}`} progress={{value:verification.filter(step=>step.done).length / verification.length * 100,label:"Verification completed"}} icon={ShieldCheck} tone="amber" href="/planner/settings?tab=verification" />
    </div>
  </section>;
}
