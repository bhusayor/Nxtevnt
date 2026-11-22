import { Suspense } from "react";
import { PublicGuestServices } from "@/components/planner/guest-services/public-guest-services";
import { isGuestServiceKind } from "@/lib/guest-services";
export const metadata = { title: "Guest services" };
type Props = { params: Promise<{ id: string; kind: string }> };
async function GuestServicesContent({ params }: Props) {
  const { id, kind } = await params;
  return isGuestServiceKind(kind) ? <PublicGuestServices id={id} kind={kind} /> : <main className="p-8">This service is unavailable.</main>;
}
export default function GuestServicesPage({ params }: Props) {
  return <Suspense fallback={<main className="min-h-dvh bg-[#f5f8f3]" aria-label="Loading guest services" />}><GuestServicesContent params={params} /></Suspense>;
}
