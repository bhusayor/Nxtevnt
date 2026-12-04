import { Suspense } from "react";
import type { Metadata } from "next";
import { PartnerEventWorkspace } from "@/components/planner/event-access/partner-event-workspace";

export const metadata: Metadata = { title: "Event invitation", robots: { index: false, follow: false } };

async function Invite({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  return <PartnerEventWorkspace token={token} />;
}

export default function PartnerPage({ params }: { params: Promise<{ token: string }> }) {
  return <Suspense fallback={<main className="min-h-dvh bg-background" aria-label="Loading invitation" />}><Invite params={params} /></Suspense>;
}
