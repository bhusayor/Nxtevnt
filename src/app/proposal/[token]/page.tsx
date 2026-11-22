import { SharedProspectDocument } from "@/components/planner/shared-prospect-document";
export default async function ProposalPage({ params }: { params: Promise<{ token: string }> }) { const { token } = await params; return <SharedProspectDocument token={token} kind="proposal" />; }
