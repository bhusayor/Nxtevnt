import { redirect } from "next/navigation";

export default async function LegacyBookings({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  const { tab } = await searchParams;
  if (tab === "availability") redirect("/planner/profile?tab=booking");
  if (tab === "requests") redirect("/planner/events?view=prospect");
  redirect("/planner/events");
}
