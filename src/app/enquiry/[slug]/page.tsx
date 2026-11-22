import { PublicEnquiryPage } from "@/components/planner/public-enquiry-page";
export default async function EnquiryPage({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: Promise<{ response?: string }> }) {
  const { slug } = await params, { response } = await searchParams;
  return <PublicEnquiryPage slug={slug} responseToken={response} />;
}
