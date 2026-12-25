"use client";

import { AttentionQueue } from "@/components/planner/attention-queue";
import { EmptyPlannerOverview } from "@/components/planner/empty-planner-overview";
import { OverviewHeader } from "@/components/planner/overview-header";
import { EventLineup } from "@/components/planner/event-lineup";
import { PlannerProfileCard } from "@/components/planner/planner-profile";
import { SavedStartingBudget } from "@/components/planner/saved-starting-budget";
import { UpcomingEvents } from "@/components/planner/upcoming-events";
import { VerificationPrompt } from "@/components/planner/verification-prompt";
import { WorkSnapshot } from "@/components/planner/work-snapshot";
import { useBrowserReady, usePlannerEvents } from "@/lib/planner-events";

export function PlannerOverview() {
  const events = usePlannerEvents();
  const ready = useBrowserReady();
  return <div className="w-full min-w-0 space-y-6 lg:space-y-7">
    <OverviewHeader showCreateAction={ready} isEmpty={ready && events.length === 0} />
    {!ready ? <div className="h-72 animate-pulse rounded-xl bg-white" aria-label="Loading your workspace" /> : <>
      <SavedStartingBudget role="planner" />
      <VerificationPrompt />
      <WorkSnapshot />
      <div id="overview-upcoming-events" className="scroll-mt-6">{events.length ? <UpcomingEvents /> : <EmptyPlannerOverview showSummary={false} />}</div>
      <div className="grid min-w-0 items-start gap-6 xl:grid-cols-[minmax(0,1fr)_320px] 2xl:grid-cols-[minmax(0,1fr)_360px]"><AttentionQueue /><div className="min-w-0 xl:sticky xl:top-6"><PlannerProfileCard /></div></div>
      <EventLineup />
    </>}
  </div>;
}
