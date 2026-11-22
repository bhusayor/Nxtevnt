import { GuestPublicForm } from "@/components/planner/guest-public-form";

export default async function GuestFormPage({ params, searchParams }: { params: Promise<{ id: string; kind: string }>; searchParams: Promise<{ form?: string | string[] }> }) {
  const { id, kind } = await params;
  const query = await searchParams;
  return <GuestPublicForm id={id} kind={kind === "collect" ? "collect" : "rsvp"} formId={typeof query.form === "string" ? query.form : "default"} />;
}
