import { Suspense } from "react";
import { BusinessClients } from "@/components/planner/business/business-clients";
export const metadata = { title: "Clients" };

async function ClientsContent({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  const { tab } = await searchParams;
  return <BusinessClients key={tab} initialTab={tab} />;
}

export default function Page({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  return <Suspense fallback={<div aria-label="Loading clients" />}><ClientsContent searchParams={searchParams} /></Suspense>;
}
