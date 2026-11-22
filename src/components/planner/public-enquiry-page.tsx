"use client";

import { useState } from "react";
import { usePlannerProfile } from "@/lib/planner-business";
import { useBrowserReady } from "@/lib/planner-events";
import { publicQuestionnaire, submitPublicQuestionnaire, useEnquiryConfig } from "@/lib/planner-enquiry";
import { Button } from "@/components/ui/button";
import { LockSimple, CheckCircle2 } from "@/components/ui/icons";
import { EnquiryJourney } from "./enquiry-journey";
import { QuestionnaireAnswerFields } from "./prospect-questionnaire";

export function PublicEnquiryPage({ slug, responseToken }: { slug: string; responseToken?: string }) {
  const ready = useBrowserReady(), profile = usePlannerProfile(), config = useEnquiryConfig();
  if (!ready) return <div className="mx-auto mt-20 h-80 max-w-md animate-pulse rounded-2xl bg-white" />;
  if (slug !== (profile.slug || "planner")) return <p className="p-10 text-center text-sm">This enquiry page is not available.</p>;
  return <main className="min-h-screen bg-[#eff3eb] px-4 py-8"><div className="mx-auto max-w-lg overflow-hidden rounded-3xl border border-[#dfe7d7] bg-white shadow-sm"><EnquiryJourney profile={profile} config={config?.slug === slug ? config : { slug }} responseToken={responseToken} /></div></main>;
}
export function PublicQuestionnairePage({ token }: { token: string }) {
  const ready = useBrowserReady(), profile = usePlannerProfile();
  const [answers, setAnswers] = useState<Record<string, string>>({}), [error, setError] = useState(""), [done, setDone] = useState(false);
  const view = ready ? publicQuestionnaire(token) : null;
  if (!ready) return <div className="mx-auto mt-20 h-80 max-w-md animate-pulse rounded-2xl bg-white" />;
  return <main className="min-h-screen bg-[#eff3eb] px-4 py-8"><div className="mx-auto max-w-xl rounded-3xl border border-border-subtle bg-white p-6">{view && !done ? <><p className="text-xs font-semibold text-brand-primary">{profile.brand}</p><h1 className="mt-3 text-2xl font-semibold">{view.title}</h1><p className="mt-2 text-sm leading-6 text-text-secondary">Share the details for {view.eventName}. Once sent, this link closes and only your planner can see your answers.</p><form onSubmit={event => { event.preventDefault(); try { submitPublicQuestionnaire(token, answers); setAnswers({}); setDone(true); } catch (problem) { setError(problem instanceof Error ? problem.message : "Your answers could not be saved."); } }} className="mt-6 space-y-6"><QuestionnaireAnswerFields sections={view.sections} answers={answers} onChange={(id, value) => setAnswers(current => ({ ...current, [id]: value }))} />{error && <p role="alert" className="text-sm text-error">{error}</p>}<Button type="submit" className="w-full">Send answers to planner</Button></form></> : <div className="py-12 text-center">{done ? <CheckCircle2 className="mx-auto size-10 text-brand-primary" /> : <LockSimple className="mx-auto size-10 text-brand-primary" />}<h1 className="mt-4 text-xl font-semibold">{done ? "Thank you. Your answers are sent." : "This response link is closed."}</h1><p className="mt-3 text-sm leading-6 text-text-secondary">Answers cannot be viewed or edited here. Contact your planner if you need to change something.</p></div>}</div></main>;
}
