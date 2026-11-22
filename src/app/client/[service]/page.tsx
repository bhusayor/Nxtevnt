import { Suspense } from "react";
import { PlannerShell } from "@/components/planner/planner-shell";
import { ClientServiceHub } from "@/components/planner/guest-services/client-service-hub";
import { isGuestServiceKind } from "@/lib/guest-services";
export const metadata = { title: "Client guest services" };
type Props = { params: Promise<{ service: string }> };
async function ClientServiceContent({ params }: Props) {
  const { service } = await params;
  if (!isGuestServiceKind(service)) return <main className="p-8">This service is unavailable.</main>;
  return <PlannerShell role="client"><ClientServiceHub key={service} kind={service} /></PlannerShell>;
}
export default function ClientServicePage({ params }: Props) {
  return <Suspense fallback={<div className="min-h-screen bg-background" aria-label="Loading client services" />}><ClientServiceContent params={params} /></Suspense>;
}
