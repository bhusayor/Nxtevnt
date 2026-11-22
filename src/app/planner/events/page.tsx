import type { Metadata } from "next";

import { PlannerEventsList } from "@/components/planner/planner-events-list";

export const metadata: Metadata = {
  title: "Events",
  description: "See and manage the events you are planning.",
};

export default async function EventsPage({ searchParams }: { searchParams: Promise<{ view?: string }> }) {
  const { view } = await searchParams;
  return <PlannerEventsList initialTab={view === "prospect" ? "prospect" : "upcoming"} />;
}
