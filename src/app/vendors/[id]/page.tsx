import { Suspense } from "react";
import { SharedVendorProfile } from "@/components/planner/business/shared-vendor-profile";
export const metadata = { title: "Vendor profile · NXTEVNT", robots: { index: false, follow: false } };
async function Content({ params }: { params: Promise<{ id: string }> }) { const { id } = await params; return <SharedVendorProfile id={id} />; }
export default function Page({ params }: { params: Promise<{ id: string }> }) { return <Suspense fallback={<main className="min-h-dvh bg-[#f6f8f3]" />}><Content params={params} /></Suspense>; }
