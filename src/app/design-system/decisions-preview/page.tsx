import type { Metadata } from "next";
import Link from "next/link";
import { EventDecisionsWorkspace } from "@/components/planner/event-decisions-workspace";
import type { PlannerEvent } from "@/lib/planner-events";

export const metadata: Metadata = { title: "Decisions · Team preview", description: "Review the decision log with fictional sample decisions." };
const example: PlannerEvent = {
  id: "team-decision-preview", name: "Adaeze & Chidi", type: "Wedding", date: "2026-12-17", startTime: "", endTime: "", location: "Lagos", city: "Lagos", currency: "NGN", timeZone: "Africa/Lagos", clientName: "Adaeze", guestCount: "450", budget: "84200000", description: "", image: "/images/auth/wedding-reception.jpg", createdAt: "2026-11-03T12:00:00Z", notes: "", stage: "event",
  sections: { tasks: [], expenses: [], proposal: [], moodboard: [], agenda: [], decisions: [], files: [] },
};
export default function DecisionsPreviewPage() {
  return <main className="app-canvas min-h-screen px-4 py-8 sm:px-8"><div className="mx-auto max-w-[1500px]"><header className="mb-7 flex flex-wrap items-end justify-between gap-4"><div><p className="text-xs font-semibold uppercase tracking-wider text-brand-primary">NXTEVNT · Team review</p><h1 className="mt-2 text-2xl font-semibold">The decision log</h1><p className="mt-2 text-sm text-text-secondary">Adaeze & Chidi’s wedding · Fictional examples for reviewing the experience.</p></div><Link href="/planner" className="text-sm font-semibold text-brand-primary hover:underline">Open planner workspace →</Link></header><EventDecisionsWorkspace event={example} demoOnly /></div></main>;
}
