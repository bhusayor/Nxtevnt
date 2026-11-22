import { Suspense } from "react";
import { PublicCrewBoard } from "@/components/planner/control-room/public-crew-board";
export const metadata = { title: "Event crew · Control room", robots: { index: false, follow: false } };
type Props = { params: Promise<{ token: string }> };
async function CrewBoardContent({ params }: Props) {
  const { token } = await params;
  return <PublicCrewBoard token={token} />;
}
export default function CrewBoardPage({ params }: Props) {
  return <Suspense fallback={<main className="min-h-dvh bg-[#f6f8f3]" aria-label="Loading crew board" />}><CrewBoardContent params={params} /></Suspense>;
}
