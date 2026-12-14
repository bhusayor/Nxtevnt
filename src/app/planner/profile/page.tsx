import { Suspense } from "react";
import type { Metadata } from "next";
import { PlannerProfilePage } from "@/components/planner/planner-profile";

export const metadata: Metadata = { title: "Planner profile", description: "Your planning brand, specialties and coverage on NXTEVNT." };
async function ProfileContent({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  const { tab } = await searchParams;
  return <PlannerProfilePage initialTab={tab} />;
}

export default function ProfilePage(props: { searchParams: Promise<{ tab?: string }> }) {
  return <Suspense fallback={<div aria-label="Loading profile" />}><ProfileContent {...props} /></Suspense>;
}
