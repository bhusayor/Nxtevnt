import { Suspense } from "react";
import { PublicClientReview } from "@/components/planner/business/public-client-review";
export const metadata = { title: "Client review · NXTEVNT", robots: { index: false, follow: false } };
async function ReviewContent({ params }: { params: Promise<{ token: string }> }) { const { token } = await params; return <PublicClientReview token={token} />; }
export default function Page({ params }: { params: Promise<{ token: string }> }) { return <Suspense fallback={<main className="min-h-dvh bg-[#f6f8f3]" />}><ReviewContent params={params} /></Suspense>; }
