"use client";

import { useEffect, useId, useRef } from "react";
import { Tooltip } from "@/components/ui/tooltip";
import { formatBudgetMoney } from "@/lib/planner-budget";
import { cn } from "@/lib/utils/cn";

export type EarningsBar = { label: string; amount: number; color: string };
type EarningsMonth = { total: number; types: EarningsBar[] };

const shortMonths = new Intl.DateTimeFormat("en-NG", { month: "short", timeZone: "UTC" });
const fullMonths = new Intl.DateTimeFormat("en-NG", { month: "long", year: "numeric", timeZone: "UTC" });
const compactMoney = (value: number, currency: string) => new Intl.NumberFormat("en-NG", {
  style: "currency", currency, currencyDisplay: "narrowSymbol", notation: "compact", maximumFractionDigits: Math.abs(value) < 1 ? 2 : 1,
}).format(value);

export function earningsMonthTitle(year: string, month: number) {
  return fullMonths.format(Date.UTC(Number(year), month, 2));
}

function chartScale(highest: number, lowest: number) {
  const target = Math.max(highest, lowest) / 4;
  if (!target) return { top: 1, span: 1, ticks: [0] };
  const power = 10 ** Math.floor(Math.log10(target));
  const interval = Math.max(0.01, ([1, 2, 2.5, 5, 10].find(step => step >= target / power) ?? 10) * power);
  const above = Math.ceil(highest / interval);
  const below = Math.ceil(lowest / interval);
  return {
    top: above * interval,
    span: (above + below) * interval,
    ticks: Array.from({ length: above + below + 1 }, (_, index) => (above - index) * interval),
  };
}

function buildStack(segments: EarningsBar[]) {
  return { segments, extent: segments.reduce((sum, segment) => sum + Math.abs(segment.amount), 0) };
}

export function EarningsMonthChart({ code, year, months, month, onMonth, split }: {
  code: string; year: string; months: EarningsMonth[]; month: number; onMonth: (month: number) => void; split: boolean;
}) {
  const hintId = useId();
  const scrollRef = useRef<HTMLDivElement>(null);
  const monthButtons = useRef<Array<HTMLButtonElement | null>>([]);

  useEffect(() => {
    const scroll = scrollRef.current, button = monthButtons.current[month];
    if (!scroll || !button) return;
    const revealMonth = () => {
      const viewport = scroll.getBoundingClientRect(), bounds = button.getBoundingClientRect();
      if (bounds.left < viewport.left || bounds.right > viewport.right) {
        scroll.scrollLeft += (bounds.left + bounds.right - viewport.left - viewport.right) / 2;
      }
    };
    revealMonth();
    const observer = new ResizeObserver(revealMonth);
    observer.observe(scroll);
    return () => observer.disconnect();
  }, [month, code]);

  const stacks = months.map(({ total, types }) => {
    const segments = split ? types : [{ label: "Total", amount: total, color: total < 0 ? "#ad6255" : "#40806a" }];
    return {
      positive: buildStack(segments.filter(segment => segment.amount > 0)),
      negative: buildStack(segments.filter(segment => segment.amount < 0)),
    };
  });
  const { top, span, ticks } = chartScale(
    Math.max(0, ...stacks.map(stack => stack.positive.extent)),
    Math.max(0, ...stacks.map(stack => stack.negative.extent)),
  );
  const y = (amount: number) => `${(top - amount) / span * 100}%`;

  function renderStack({ segments, extent }: ReturnType<typeof buildStack>, negative = false) {
    if (!extent) return null;
    return <span
      className={cn("absolute inset-x-0 flex overflow-hidden", negative ? "flex-col rounded-b-lg" : "flex-col-reverse rounded-t-lg")}
      style={{ top: y(negative ? 0 : extent), height: `${extent / span * 100}%` }}
    >
      {segments.map(({ label, amount, color }) => <span key={label} style={{ height: `${Math.abs(amount) / extent * 100}%`, backgroundColor: color }} className="w-full shrink-0" />)}
    </span>;
  }

  return <div className="grid grid-cols-[3.25rem_minmax(0,1fr)] sm:grid-cols-[3.75rem_minmax(0,1fr)]" role="group" aria-label={`${code} monthly earnings for ${year}`} aria-describedby={hintId}>
    <p id={hintId} className="sr-only">Use the left and right arrow keys to select a month.</p>
    <div aria-hidden="true" className="relative h-[14.5rem] text-right text-[10px] tabular-nums text-text-secondary sm:h-[16.5rem] sm:text-xs">
      <span className="absolute top-1.5 right-2 text-[10px] font-semibold sm:right-3 sm:text-[11px]">Total</span>
      <div className="absolute inset-x-0 top-7 bottom-9">
        {ticks.map(tick => <span key={tick} className="absolute right-2 -translate-y-1/2 whitespace-nowrap sm:right-3" style={{ top: y(tick) }}>{compactMoney(tick, code)}</span>)}
      </div>
    </div>
    <div ref={scrollRef} className="overflow-x-auto pb-1">
      <div className="relative grid h-[14.5rem] min-w-[590px] grid-cols-12 sm:h-[16.5rem]">
        <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-7 bottom-9">
          {ticks.map(tick => <span key={tick} className={cn("absolute inset-x-0 border-t", tick === 0 ? "border-border-strong" : "border-dashed border-border-subtle")} style={{ top: y(tick) }} />)}
        </div>
        {months.map(({ total, types }, index) => {
          const { positive, negative } = stacks[index];
          const monthTitle = earningsMonthTitle(year, index);
          const totalLabel = formatBudgetMoney(total, code);
          const activeTypes = types.filter(type => type.amount !== 0);
          return <Tooltip key={index} content={<div className="min-w-40 space-y-2 py-1">
            <p className="text-sm font-semibold">{monthTitle}</p>
            <p className="flex justify-between gap-4 text-white/85"><span>{activeTypes.some(type => type.amount < 0) ? "Net received" : "Total received"}</span><strong className="whitespace-nowrap tabular-nums text-white">{totalLabel}</strong></p>
            {activeTypes.length ? <ul className="space-y-1 border-t border-white/20 pt-2">
              {activeTypes.map(({ label, amount, color }) => <li key={label} className="flex items-center justify-between gap-4">
                <span className="inline-flex items-center gap-2"><span aria-hidden="true" className="size-2 shrink-0 rounded-full" style={{ backgroundColor: color }} />{label}</span>
                <strong className="whitespace-nowrap tabular-nums">{formatBudgetMoney(amount, code)}</strong>
              </li>)}
            </ul> : <p className="text-white/75">No earnings in this month.</p>}
          </div>}><button
            ref={button => { monthButtons.current[index] = button; }}
            type="button"
            aria-label={`${monthTitle}, ${totalLabel} total`}
            aria-pressed={index === month}
            tabIndex={index === month ? 0 : -1}
            onClick={() => onMonth(index)}
            onKeyDown={event => {
              const next = { ArrowLeft: index - 1, ArrowRight: index + 1, Home: 0, End: 11 }[event.key];
              if (next === undefined) return;
              event.preventDefault();
              const target = Math.max(0, Math.min(11, next));
              onMonth(target);
              monthButtons.current[target]?.focus({ preventScroll: true });
            }}
            className={cn("relative mx-0.5 min-w-0 rounded-lg transition-colors hover:bg-background-subtle/70 focus-visible:z-10 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand-primary", index === month && "bg-[#eaf3ed]/70 ring-1 ring-inset ring-[#9ebba8]")}
          >
            <span aria-hidden="true" className="absolute inset-x-0 top-7 bottom-9 mx-auto w-3/5 max-w-14">
              {renderStack(positive)}
              {renderStack(negative, true)}
              {!positive.extent && !negative.extent && <span className="absolute inset-x-0 h-0.5 -translate-y-full rounded-t bg-border-subtle" style={{ top: y(0) }} />}
            </span>
            <span aria-hidden="true" className={cn("absolute inset-x-0 top-1.5 text-center text-[10px] font-semibold tabular-nums sm:text-[11px]", total ? "text-text-primary" : "text-text-secondary")}>{compactMoney(total, code)}</span>
            <span className={cn("absolute inset-x-0 bottom-2 text-center text-xs text-text-secondary", index === month && "font-semibold text-brand-primary")}>{shortMonths.format(Date.UTC(Number(year), index, 2))}</span>
          </button></Tooltip>;
        })}
      </div>
    </div>
  </div>;
}
