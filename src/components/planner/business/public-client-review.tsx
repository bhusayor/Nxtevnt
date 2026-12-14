"use client";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useBrowserReady } from "@/lib/planner-events";
import { usePlannerProfile } from "@/lib/planner-business";
import { useBusinessWorkspace } from "@/lib/planner-business-workspace";
import { reviewCriteria, type ReviewRatings } from "@/lib/planner-profile-types";
import { submitClientReview } from "@/lib/planner-client-reviews";
export function PublicClientReview({ token }: { token: string }) {
  const ready = useBrowserReady(), profile = usePlannerProfile(), store = useBusinessWorkspace();
  const [ratings, setRatings] = useState<Partial<ReviewRatings>>({});
  const [services, setServices] = useState("");
  const complete = reviewCriteria.every(criterion => ratings[criterion]);
  const [body, setBody] = useState(""), [error, setError] = useState("");
  const request = store.reviewRequests.find(request => request.token === token);
  if (!ready) return <main className="min-h-dvh bg-[#f6f8f3]" />;
  return <main className="flex min-h-dvh items-center justify-center bg-[#f6f8f3] p-5"><article className="w-full max-w-lg rounded-3xl border border-[#dce5d9] bg-white p-7 sm:p-10"><p className="text-[10px] font-semibold uppercase tracking-[.18em] text-[#9b7b3e]">{profile.brand}</p>{!request ? <><h1 className="mt-5 text-2xl font-semibold">Review link unavailable</h1><p className="mt-3 text-sm leading-6 text-text-secondary">Ask your planner for a current link. Preview links use the browser where they were created.</p></> : request.submittedAt ? <><h1 className="mt-5 text-2xl font-semibold">Thank you for sharing.</h1><p className="mt-3 text-sm leading-7 text-text-secondary">Your review has been recorded. This link is now closed.</p></> : <form className="mt-5 space-y-5" onSubmit={e => { e.preventDefault(); try { if (!complete) throw Error("Rate each part of your experience."); submitClientReview(token, 5, body, ratings as ReviewRatings, services.split(",")); setError(""); } catch (problem) { setError(problem instanceof Error ? problem.message : "Could not save your review."); } }}><h1 className="text-2xl font-semibold tracking-tight">How was your experience?</h1><p className="text-sm leading-7 text-text-secondary">Hi {request.clientName.split(" ")[0]}, your words help others choose their planner.</p><div className="grid grid-cols-2 gap-3">{reviewCriteria.map(criterion => <Select key={criterion} label={criterion} placeholder="Choose a rating" value={ratings[criterion] ? String(ratings[criterion]) : ""} onValueChange={value => setRatings(current => ({ ...current, [criterion]: Number(value) }))} options={[1, 2, 3, 4, 5].map(value => ({ label: `${value} / 5`, value: String(value) }))} />)}</div><Input label="Services you used" optional value={services} maxLength={240} onChange={event => setServices(event.target.value)} placeholder="e.g. Full planning, décor" /><Textarea label="Your review" required minLength={5} maxLength={4000} rows={5} value={body} onChange={e => setBody(e.target.value)} placeholder="What did your planner make easier? What stayed with you?" />{error && <p role="alert" className="text-xs text-error">{error}</p>}<Button type="submit">Submit review</Button><p className="text-[10px] leading-5 text-text-tertiary">Your review will appear on your planner’s public profile.</p></form>}</article></main>;
}
