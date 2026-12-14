"use client";

import { useState } from "react";
import { CalendarDays, Star } from "@/components/ui/icons";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { quoteDay } from "@/lib/event-quotes";
import type { VendorReview } from "@/lib/planner-business-workspace";
import { formatShortEventDate, type PlannerEvent } from "@/lib/planner-events";
import type { VendorWithEvents } from "@/lib/planner-vendors";
import { cn } from "@/lib/utils/cn";
import { BusinessEmpty, BusinessPagination, businessPanel } from "./business-ui";

export function VendorRating({ score }: { score?: number }) {
  return score === undefined ? <span className="text-text-tertiary">No ratings</span> :
    <span className="inline-flex items-center gap-1.5 font-semibold tabular-nums text-text-primary">
      <Star className="size-3.5 text-[#a77a2c]" weight="fill" aria-hidden="true" />{score.toFixed(1)}<span className="sr-only"> out of 5</span>
    </span>;
}

export function VendorReviewScore({ rating }: { rating: number }) {
  return <span className="inline-flex items-center gap-2">
    <span className="relative leading-none text-[#dbd9d1]" aria-hidden="true">★★★★★
      <span className="absolute inset-y-0 left-0 overflow-hidden text-[#a77a2c]" style={{ width: `${Math.min(5, Math.max(0, rating)) * 20}%` }}>★★★★★</span>
    </span>
    <strong className="text-xs tabular-nums">{rating.toFixed(1)}<span className="sr-only"> out of 5</span></strong>
  </span>;
}

export function VendorReviews({ reviews, vendors, events }: { reviews: VendorReview[]; vendors: VendorWithEvents[]; events: readonly PlannerEvent[] }) {
  const [query, setQuery] = useState("");
  const [eventFilter, setEventFilter] = useState("all");
  const [ratingFilter, setRatingFilter] = useState("all");
  const [sort, setSort] = useState("recent");
  const [page, setPage] = useState(0);
  const rows = reviews.map(review => ({
    ...review,
    vendor: vendors.find(vendor => vendor.id === review.vendorId)?.name || "Saved vendor",
    eventName: events.find(event => event.id === review.eventId)?.name || review.eventName,
  }));
  const eventOptions = [...new Map(rows.flatMap(row => row.eventName ? [[row.eventId || row.eventName, row.eventName] as const] : [])).entries()]
    .sort((a, b) => a[1].localeCompare(b[1])).map(([value, label]) => ({ value, label }));
  const needle = query.trim().toLowerCase();
  const visible = rows.filter(row => `${row.vendor} ${row.eventName ?? ""} ${row.note}`.toLowerCase().includes(needle)
    && (eventFilter === "all" || (eventFilter === "unlinked" ? !row.eventName : (row.eventId || row.eventName) === eventFilter))
    && (ratingFilter === "all" || (ratingFilter === "lower" ? row.rating < 4 : row.rating >= Number(ratingFilter))))
    .sort((a, b) => (sort === "highest" ? b.rating - a.rating : sort === "lowest" ? a.rating - b.rating : 0)
      || (sort === "oldest" ? a.createdAt.localeCompare(b.createdAt) : b.createdAt.localeCompare(a.createdAt)));
  const hasFilters = Boolean(query || eventFilter !== "all" || ratingFilter !== "all");
  function clearFilters() { setQuery(""); setEventFilter("all"); setRatingFilter("all"); setPage(0); }

  if (!reviews.length) return <BusinessEmpty title="No vendor reviews yet" detail="Open a vendor and choose Write review to record your experience." />;

  return <section aria-label="Vendor reviews" className="space-y-4">
    <div className="grid gap-2.5 sm:grid-cols-2 xl:grid-cols-[minmax(12rem,1fr)_minmax(10rem,14rem)_10rem_10rem]">
      <Input aria-label="Search vendor reviews" placeholder="Search vendor, event or review" value={query} onChange={e => { setQuery(e.target.value); setPage(0); }} />
      <div className="min-w-0 [&>div]:grid-cols-[minmax(0,1fr)]"><Select ariaLabel="Filter reviews by event" value={eventFilter} onValueChange={value => { setEventFilter(value); setPage(0); }} className="min-w-0 [&>span:first-child]:min-w-0 [&>span:first-child]:truncate" options={[{ value: "all", label: "All events" }, ...eventOptions, ...(rows.some(row => !row.eventName) ? [{ value: "unlinked", label: "No event linked" }] : [])]} /></div>
      <Select ariaLabel="Filter reviews by rating" value={ratingFilter} onValueChange={value => { setRatingFilter(value); setPage(0); }} options={[{ value: "all", label: "All ratings" }, { value: "5", label: "5 stars" }, { value: "4", label: "4 stars and up" }, { value: "lower", label: "Below 4 stars" }]} />
      <Select ariaLabel="Sort vendor reviews" value={sort} onValueChange={value => { setSort(value); setPage(0); }} options={[{ value: "recent", label: "Newest first" }, { value: "oldest", label: "Oldest first" }, { value: "highest", label: "Highest rated" }, { value: "lowest", label: "Lowest rated" }]} />
    </div>
    <div className="flex items-center justify-between gap-2"><p aria-live="polite" className="text-xs text-text-secondary">{visible.length} {visible.length === 1 ? "review" : "reviews"}</p>{hasFilters && <Button size="xs" variant="ghost" onClick={clearFilters}>Clear filters</Button>}</div>
    {visible.length ? <div className="grid gap-3 md:grid-cols-2">{visible.slice(page * 10, page * 10 + 10).map(review => <article key={review.id} className={cn(businessPanel, "flex min-w-0 flex-col gap-3 p-4 sm:p-5")}>
      <div className="flex flex-wrap items-start justify-between gap-2">
        <h3 className="text-sm font-semibold">{review.vendor}</h3>
        <VendorReviewScore rating={review.rating} />
      </div>
      <p className="flex items-start gap-1.5 text-xs font-medium text-text-secondary"><CalendarDays className="size-3.5 shrink-0" aria-hidden="true" />{review.eventName || "No event linked"}</p>
      <p className="whitespace-pre-wrap break-words text-xs leading-6 text-text-secondary">{review.note}</p>
      <time dateTime={review.createdAt} className="mt-auto text-xs text-text-tertiary">{formatShortEventDate(quoteDay(review.createdAt))}</time>
    </article>)}</div> : <BusinessEmpty title="No reviews match" detail="Try another search or clear the filters." />}
    <BusinessPagination count={visible.length} page={page} setPage={setPage} />
  </section>;
}
