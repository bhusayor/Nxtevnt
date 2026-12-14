import { SharedInvoice } from "@/components/planner/business/shared-invoice";
export default async function InvoicePage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  return <SharedInvoice token={token} />;
}
