"use client";

import { Eye, MessageSquareText } from "@/components/ui/icons";
import { OverviewMetricCard } from "@/components/planner/overview-metric-card";
import { usePlannerInquiries, useProfileMetrics } from "@/lib/planner-business";

export function ProfilePerformance() {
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
  const counts = [
    { detail: "Last 30 days", start: days.getTime(), tone: "sage" as const },
    { detail: "Last 3 months", start: monthsAgo(3), tone: "blue" as const },
    { detail: "Last 12 months", start: monthsAgo(12), tone: "lilac" as const },
  ];
  return <section aria-labelledby="profile-performance-title" className="space-y-4">
    <div><h2 id="profile-performance-title" className="text-lg font-semibold">Profile performance</h2><p className="mt-1 text-sm text-text-secondary">See how many people find your page and get in touch.</p></div>
    <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
      {counts.map(({ detail, start, tone }) => <OverviewMetricCard key={detail} label="Profile views" detail={detail} value={views.filter(metric => isWithin(metric.at, start)).length} icon={Eye} tone={tone} compact animate={false} />)}
      <OverviewMetricCard label="Inquiries from your page" detail="Last 30 days" value={inquiries.filter(inquiry => inquiry.receivedVia === "NXTEVNT profile" && isWithin(inquiry.createdAt, days.getTime())).length} icon={MessageSquareText} tone="amber" compact animate={false} />
    </div>
  </section>;
}
