import { SharedProspectDocument } from "@/components/planner/shared-prospect-document";
export default async function InvoicePage({ params }: { params: Promise<{ token: string }> }) { const { token } = await params; return <SharedProspectDocument token={token} kind="invoice" />; }
