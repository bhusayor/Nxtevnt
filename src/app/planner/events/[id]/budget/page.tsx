import type { Metadata } from "next";
import { redirect } from "next/navigation";

export const metadata: Metadata = {
  title: "Event budget",
  description: "Review an event’s budget, bookings and payments.",
};

export default async function EventBudgetPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  redirect(`/planner/events/${encodeURIComponent(id)}?section=budget`);
}
