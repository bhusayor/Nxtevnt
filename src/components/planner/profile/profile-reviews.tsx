"use client";

import { useId, useState } from "react";
import { AlertTriangle, ChartBar, Check, Eye, Filter, MessageSquareText, Star } from "@/components/ui/icons";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";
import { SearchInput } from "@/components/ui/search-input";
import { Textarea } from "@/components/ui/textarea";
import { ActionMenu } from "@/components/ui/action-menu";
import { ServiceDialog } from "@/components/planner/guest-services/service-ui";
import { formatEventDate } from "@/lib/planner-events";
import { updateClientReview } from "@/lib/planner-client-reviews";
import { profileEventTypes, reviewCriteria, reviewStatuses, type ProfileReview } from "@/lib/planner-profile-types";
import { cn } from "@/lib/utils/cn";
import { TableIdentity } from "../business/business-ui";
import { ProfileSection } from "./profile-fields";

const statusStyles = { Pending: "bg-[#fff3da] text-[#795416]", "Verified by planner": "bg-[#e4f2e7] text-[#306445]", Disputed: "bg-error-soft text-error" };
const typeOptions = [{ label: "All event types", value: "all" }, ...profileEventTypes.map(type => ({ label: type, value: type }))];
const reviewStatus = (review: ProfileReview) => review.status ?? "Pending";
const reviewType = (review: ProfileReview) => review.eventType ?? "Other";
const scores = [1, 2, 3, 4, 5];
const formatScore = (score: number) => score.toFixed(1);

const eventColors = { Wedding: "#4d9478", Corporate: "#6191ac", Party: "#be8a49", Other: "#8c7fa3" };
const eventStyles = { Wedding: "bg-[#e4f2e7] text-[#306445]", Corporate: "bg-[#e8f2f8] text-[#305a72]", Party: "bg-[#faf0df] text-[#795416]", Other: "bg-[#efebf4] text-[#5d4c74]" };

function EventTypeBadge({ review }: { review: ProfileReview }) {
  const type = reviewType(review);
  return <span className={cn("inline-block rounded-full px-2.5 py-1 text-sm font-medium", eventStyles[type])}>{type}</span>;
}

function ReviewStatusBadge({ review }: { review: ProfileReview }) {
  const status = reviewStatus(review);
  return <span className={cn("inline-block rounded-full px-2.5 py-1 text-sm font-medium", statusStyles[status])}>{status}</span>;
}

function ReviewServices({ review, compact=false }: { review: ProfileReview; compact?:boolean }) {
  return review.services?.length ? <div className={cn("flex min-w-0 gap-1",compact?"max-w-56 flex-nowrap":"flex-wrap")}>{(compact?review.services.slice(0,2):review.services).map(service => <span key={service} className={cn("max-w-full rounded-full bg-[#eef2f7] px-2 py-1 text-sm text-text-secondary",compact?"truncate":"break-words")} title={service}>{service}</span>)}{compact&&review.services.length>2&&<span className="shrink-0 text-sm text-text-secondary" title={review.services.slice(2).join(", ")}>+{review.services.length-2}</span>}</div> : <span className="text-sm text-text-tertiary">Not recorded</span>;
}

function ReviewDetails({ review, close, reply, dispute }: { review: ProfileReview; close: () => void; reply: () => void; dispute: () => void }) {
  return <ServiceDialog title="Review details" description={review.author} onClose={close} contentClassName="max-w-xl" footer={<div className="flex flex-wrap justify-end gap-2"><Button type="button" size="sm" variant="outline" className="border-error/30 text-error hover:border-error/50 hover:bg-error-soft" onClick={dispute}>Dispute review</Button><Button type="button" size="sm" onClick={reply}>{review.reply ? "Edit reply" : "Reply to review"}</Button></div>}>
    <dl className="grid gap-4 sm:grid-cols-2">
      <div><dt className="mb-1.5 text-sm text-text-secondary">Event</dt><dd className="flex flex-wrap items-center gap-2 text-sm font-semibold">{review.eventName || "Event not recorded"}<EventTypeBadge review={review} /></dd>{review.eventDate && <dd className="mt-1 text-sm text-text-secondary">{formatEventDate(review.eventDate)}</dd>}</div>
      <div><dt className="mb-1.5 text-sm text-text-secondary">Services</dt><dd><ReviewServices review={review} /></dd></div>
    </dl>
    <section aria-label="Review ratings" className="mt-4 rounded-xl border border-border-subtle bg-background-subtle px-4 py-3">
      <p className="flex flex-wrap items-center justify-center gap-2 pb-2 text-sm"><Star className="size-5 text-[#ad7926]" weight="fill" aria-hidden="true" /><strong className="text-lg tabular-nums">{review.rating.toFixed(2)}</strong><span className="text-text-secondary">Overall rating</span></p>
      <dl className="divide-y divide-border-subtle">{reviewCriteria.map(label => {
        const score = review.ratings?.[label];
        return <div key={label} className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1 py-2 text-sm"><dt>{label}</dt><dd className="flex items-center gap-2 text-sm text-text-secondary">{score === undefined ? "Not provided" : <><span aria-hidden="true" className="flex gap-0.5 text-[#ad7926]">{scores.map(star => <Star key={star} className="size-3.5" weight={star <= score ? "fill" : "regular"} />)}</span><span className="whitespace-nowrap font-semibold tabular-nums">{score} / 5</span></>}</dd></div>;
      })}</dl>
    </section>
    <div className="mt-4"><ReviewStatusBadge review={review} /><p className="mt-2 whitespace-pre-wrap break-words text-sm text-text-secondary">{review.body}</p></div>
    {review.reply && <p className="mt-3 whitespace-pre-wrap break-words rounded-lg bg-background-subtle p-3 text-sm"><strong>Your reply</strong><br />{review.reply}</p>}
    {review.disputeReason && <p className="mt-2 break-words text-sm text-error">{review.disputeReason}</p>}
  </ServiceDialog>;
}

function RatingDistribution({ title, reviews, score, large = false }: { title: string; reviews: ProfileReview[]; score: (review: ProfileReview) => number | undefined; large?: boolean }) {
  const buckets = [1, 2, 3, 4].map(start => {
    const counts = profileEventTypes.map(type => reviews.filter(review => {
      const value = score(review);
      return reviewType(review) === type && value !== undefined && value >= start && (start === 4 ? value <= 5 : value < start + 1);
    }).length);
    return { start, counts, total: counts.reduce((sum, count) => sum + count, 0) };
  });
  const max = Math.max(1, ...buckets.map(bucket => bucket.total));
  return <section className="rounded-xl border border-border-subtle p-3">
    <h3 className="text-sm font-semibold">{title}</h3>
    <div className="mt-3 grid grid-cols-4 gap-2">{buckets.map(({ start, counts, total }) =>
      <div className="text-center text-sm text-text-secondary" key={start} aria-label={`${start} to ${start + 1} stars, ${total} ratings`}>
        <div aria-hidden="true" className={cn("mx-auto flex w-full max-w-11 flex-col-reverse overflow-hidden rounded-md bg-background-subtle", large ? "h-32" : "h-16")}>{profileEventTypes.map((type, index) => counts[index] > 0 && <span key={type} title={`${type}: ${counts[index]}`} style={{ height: `${100 * counts[index] / max}%`, backgroundColor: eventColors[type] }} />)}</div>
        <p className="mt-1.5">{start}–{start + 1}</p><p className="font-medium tabular-nums">{total}</p>
      </div>)}</div>
  </section>;
}

function ReviewAnalytics({ reviews, close }: { reviews: ProfileReview[]; close: () => void }) {
  const [period, setPeriod] = useState("all");
  const [type, setType] = useState("all");
  const start = new Date();
  start.setFullYear(start.getFullYear() - 1);
  const rows = reviews.filter(review => (type === "all" || reviewType(review) === type) && (period === "all" || Date.parse(review.createdAt) >= start.getTime()));
  return <ServiceDialog title="Review analytics" wide contentClassName="max-w-4xl" description={`${rows.length} ${rows.length === 1 ? "review" : "reviews"}`} onClose={close}>
    <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
      <div className="flex gap-1 rounded-lg bg-background-subtle p-1">{[{ label: "All time", value: "all" }, { label: "Last 12 months", value: "year" }].map(option => <Button size="sm" type="button" key={option.value} aria-pressed={period === option.value} variant={period === option.value ? "soft" : "ghost"} onClick={() => setPeriod(option.value)}>{option.label}</Button>)}</div>
      <div className="flex flex-wrap gap-1.5" aria-label="Analytics event type">{typeOptions.map(option => <Button type="button" size="xs" variant={type === option.value ? "soft" : "outline"} key={option.value} aria-pressed={type === option.value} onClick={() => setType(option.value)} leadingIcon={option.value !== "all" && <span aria-hidden="true" className="size-2 rounded-full" style={{ backgroundColor: eventColors[option.value as keyof typeof eventColors] }} />}>{option.value === "all" ? "All types" : option.label}</Button>)}</div>
    </div>
    <div className="grid gap-3 sm:grid-cols-2">
      <section className="rounded-xl border border-border-subtle p-3"><h3 className="mb-3 text-sm font-semibold">Rating breakdown</h3>
        <dl className="space-y-2.5">{reviewCriteria.map(label => {
          const values = rows.flatMap(review => review.ratings?.[label] ?? []);
          const average = values.length ? values.reduce((total, value) => total + value, 0) / values.length : 0;
          return <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)_3rem] items-center gap-2 text-sm" key={label}><dt>{label}</dt><span className="h-2 rounded-full bg-background-subtle" aria-hidden="true"><span className="block h-full rounded-full bg-[#bd8c49]" style={{ width: `${20 * average}%` }} /></span><dd className="text-right font-semibold">{values.length ? `${formatScore(average)} / 5` : "—"}</dd></div>;
        })}</dl>
      </section>
      <RatingDistribution title="Ratings distribution" reviews={rows} score={review => review.rating} large />
    </div>
    <h3 className="mb-3 mt-5 text-sm font-semibold">Distributions by rating</h3>
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{reviewCriteria.map(label => <RatingDistribution key={label} title={label} reviews={rows} score={review => review.ratings?.[label]} />)}</div>
  </ServiceDialog>;
}

const reviewHeadings = ["Client name", "Event name & date", "Event type", "Services", "Score", "Status", "Actions"];

export function ProfileReviews({ reviews }: { reviews: ProfileReview[] }) {
  const [query, setQuery] = useState("");
  const [type, setType] = useState("all");
  const [status, setStatus] = useState("all");
  const [rating, setRating] = useState("all");
  const [details, setDetails] = useState("");
  const [reply, setReply] = useState("");
  const [dispute, setDispute] = useState("");
  const [draft, setDraft] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [analytics, setAnalytics] = useState(false);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const filtersId = useId();
  const filterCount = [type, status, rating].filter(filter => filter !== "all").length;
  const rows = reviews.filter(review =>
    (type === "all" || reviewType(review) === type)
    && (status === "all" || reviewStatus(review) === status)
    && (rating === "all" || Math.round(review.rating) === Number(rating))
    && [review.author, review.eventName, review.body, ...(review.services ?? [])].join(" ").toLowerCase().includes(query.trim().toLowerCase()),
  ).sort((a,b) => b.createdAt.localeCompare(a.createdAt));
  const selected = reviews.find(review => review.id === (dispute || details));
  function save(id: string, patch: Parameters<typeof updateClientReview>[1]) {
    try {
      updateClientReview(id, patch);
      setError("");
      setMessage("Review updated.");
      return true;
    } catch {
      setMessage("");
      setError("The review couldn’t be updated. Try again.");
      return false;
    }
  }
  function startReply(review: ProfileReview) {
    setError("");
    setDetails(""); setDispute(""); setReply(review.id); setDraft(review.reply ?? "");
  }
  function startDispute(review: ProfileReview) {
    setError("");
    setDetails(""); setReply(""); setDispute(review.id); setDraft(review.disputeReason ?? "");
  }

  return <ProfileSection title="Client reviews" icon={Star} action={<div className="flex w-full min-w-0 items-center gap-2 sm:w-auto">
    <div className="min-w-0 flex-1 sm:w-60"><SearchInput aria-label="Search reviews" placeholder="Search reviews" value={query} onChange={e => setQuery(e.target.value)} onClear={() => setQuery("")} /></div>
    <Button className="h-10" size="sm" type="button" variant={filterCount ? "soft" : "outline"} aria-expanded={filtersOpen} aria-controls={filtersId} leadingIcon={<Filter className="size-4" aria-hidden="true" />} onClick={() => setFiltersOpen(value => !value)}>Filters{filterCount ? ` (${filterCount})` : ""}</Button>
  </div>}>
    <div id={filtersId} hidden={!filtersOpen} className="mb-4 rounded-xl border border-border-subtle bg-background-subtle p-3">
      <div className="grid gap-2 sm:grid-cols-3">
        <Select label="Event type" ariaLabel="Review event type" value={type} onValueChange={setType} options={typeOptions} />
        <Select label="Status" ariaLabel="Review status" value={status} onValueChange={setStatus} options={[{ label: "All statuses", value: "all" }, ...reviewStatuses.map(status => ({ label: status, value: status }))]} />
        <Select label="Rating" ariaLabel="Review rating" value={rating} onValueChange={setRating} options={[{ label: "All ratings", value: "all" }, ...scores.map(score => ({ label: `${score} star${score > 1 ? "s" : ""}`, value: String(score) }))]} />
      </div>
      {filterCount > 0 && <Button className="mt-2" size="xs" variant="ghost" type="button" onClick={() => { setType("all"); setStatus("all"); setRating("all"); }}>Clear filters</Button>}
    </div>
    {message && <p role="status" className="mb-3 text-sm text-text-secondary">{message}</p>}
    {error && !reply && !dispute && <p role="alert" className="mb-3 text-sm text-error">{error}</p>}
    <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
      <p className="text-sm text-text-secondary" aria-live="polite">{rows.length} {rows.length === 1 ? "review" : "reviews"}</p>
      <Button size="sm" type="button" variant="outline" leadingIcon={<ChartBar className="size-4" aria-hidden="true" />} onClick={() => setAnalytics(true)}>Review analytics</Button>
    </div>
    {rows.length ? <div className="overflow-x-auto rounded-xl border border-border-subtle"><table aria-label="Client reviews" className="planner-data-table w-full min-w-[1050px] text-left text-sm">
      <thead className="bg-[#f5f8f4] text-sm uppercase text-text-tertiary"><tr>{reviewHeadings.map(heading => <th scope="col" key={heading} className="p-4 font-medium">{heading}</th>)}</tr></thead>
      <tbody className="divide-y divide-border-subtle">{rows.map(review => <tr key={review.id}>
        <td className="p-4 align-top"><TableIdentity name={review.author} /></td>
        <td className="p-4 align-top"><span className="block max-w-52 truncate font-medium" title={review.eventName}>{review.eventName || "Event not recorded"}</span>{review.eventDate && <span className="mt-0.5 block text-sm text-text-secondary">{formatEventDate(review.eventDate)}</span>}</td>
        <td className="p-4 align-top"><EventTypeBadge review={review} /></td>
        <td className="p-4 align-top"><ReviewServices review={review} compact /></td>
        <td className="whitespace-nowrap p-4 align-top"><Star className="mr-1 inline-block size-4 shrink-0 text-[#ad7926]" weight="fill" />{formatScore(review.rating)}</td>
        <td className="p-4 align-top"><ReviewStatusBadge review={review} /></td>
        <td className="p-4 align-top"><ActionMenu label={`Actions for ${review.author}’s review`} items={[
          { label: "View details", icon: <Eye />, onSelect: () => setDetails(review.id) },
          { label: review.reply ? "Edit reply" : "Reply to review", icon: <MessageSquareText />, onSelect: () => startReply(review) },
          { label: "Dispute review", icon: <AlertTriangle />, onSelect: () => startDispute(review), destructive: true },
          ...(reviewStatus(review) !== "Verified by planner" ? [{ label: "Verify review", icon: <Check />, onSelect: () => save(review.id, { status: "Verified by planner", disputeReason: undefined }) }] : []),
        ]} /></td>
      </tr>)}</tbody>
    </table></div> : <p className="rounded-xl bg-background-subtle p-5 text-sm text-text-secondary">{reviews.length ? "No reviews match these filters." : "No client reviews yet."}</p>}
    {reply && <ServiceDialog title="Reply to review" description={reviews.find(review => review.id === reply)?.author} onClose={() => { setReply(""); setError(""); }}>
      <form className="space-y-3" onSubmit={e => { e.preventDefault(); if (draft.trim() && save(reply, { reply: draft.trim() })) setReply(""); }}>
        <Textarea label="Your reply" value={draft} maxLength={2000} onChange={e => setDraft(e.target.value)} />
        {error && <p role="alert" className="text-sm text-error">{error}</p>}
        <Button size="sm" type="submit" disabled={!draft.trim()}>Save reply</Button>
      </form>
    </ServiceDialog>}
    {analytics && <ReviewAnalytics reviews={reviews} close={() => setAnalytics(false)} />}
    {selected && (dispute ? <ServiceDialog title="Dispute review" description={selected.author} onClose={() => { setDispute(""); setError(""); }}><form className="space-y-3" onSubmit={e => { e.preventDefault(); if (draft.trim() && save(selected.id, { status: "Disputed", disputeReason: draft.trim() })) setDispute(""); }}><Textarea label="Reason for dispute" required value={draft} onChange={e => setDraft(e.target.value)} maxLength={2000} />{error && <p role="alert" className="text-sm text-error">{error}</p>}<Button type="submit" disabled={!draft.trim()}>Save dispute</Button></form></ServiceDialog> : <ReviewDetails review={selected} close={() => setDetails("")} reply={() => startReply(selected)} dispute={() => startDispute(selected)} />)}
  </ProfileSection>;
}
