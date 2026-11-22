import { PublicQuestionnairePage } from "@/components/planner/public-enquiry-page";
export default async function ResponsePage({ params }: { params: Promise<{ token: string }> }) { const { token } = await params; return <PublicQuestionnairePage token={token} />; }
