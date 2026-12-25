"use client";

import { useEffect, useRef, useState, type ReactNode, type ElementType } from "react";
import Link from "next/link";
import { ArrowUpRight, X } from "@/components/ui/icons";
import { cn } from "@/lib/utils/cn";

type Tone = "neutral" | "sage" | "lilac" | "amber" | "blue" | "rose" | "orange";

const tones: Record<Tone, { icon: string; track: string; fill: string; footer: string }> = {
  neutral: { icon: "bg-[#eef1f0] text-[#58655f]", track: "bg-[#e8ecea]", fill: "bg-[#7b8981]", footer: "bg-[#f4f6f5] text-[#58655f]" },
  sage: { icon: "bg-[#eaf3ed] text-[#37634a]", track: "bg-[#e8f0e9]", fill: "bg-[#5f9871]", footer: "bg-[#f1f7f2] text-[#42634e]" },
  lilac: { icon: "bg-[#f1edf8] text-[#705987]", track: "bg-[#eee9f5]", fill: "bg-[#8b72a8]", footer: "bg-[#f7f4fb] text-[#705987]" },
  amber: { icon: "bg-[#faf0e2] text-[#90683b]", track: "bg-[#f5ebdb]", fill: "bg-[#d69a52]", footer: "bg-[#fdf8ef] text-[#8a6537]" },
  blue: { icon: "bg-[#eaf2f8] text-[#446d8b]", track: "bg-[#e6eff6]", fill: "bg-[#6891b0]", footer: "bg-[#f1f7fb] text-[#446d8b]" },
  orange: { icon: "bg-[#fff0e6] text-[#bd632b]", track:"bg-[#ffeadb]", fill:"bg-[#d7864a]", footer:"bg-[#fff5ec] text-[#9b5225]" },
  rose: { icon: "bg-[#faecec] text-[#a34c4c]", track: "bg-[#f6e7e7]", fill: "bg-[#bf7777]", footer: "bg-[#fdf5f5] text-[#a34c4c]" },
};

type MetricCardProps = {
  label: string;
  value: ReactNode;
  preserveLayout?: boolean;
  clearable?: boolean;
  detail?: ReactNode;
  comparison?: { total: string | number; suffix: string };
  icon: ElementType;
  tone?: Tone;
  progress?: { value: number; label: string };
  animateCurrency?: boolean;
  compact?: boolean;
  className?: string;
  readable?: boolean;
  detailClassName?: string;
  animate?: boolean;
  href?: string;
  onClick?: () => void;
  pressed?: boolean;
  badge?: string;
  supportingText?: string;
};

function countTarget(value: string | number, animateCurrency: boolean) {
  if (typeof value === "number" && Number.isInteger(value) && value >= 0) return { number: value, prefix: "", suffix: "", grouped: value >= 1000 };
  const currency = animateCurrency ? /^(₦)(\d[\d,]*)$/.exec(String(value)) : null;
  if (currency) {
    const number = Number(currency[2].replaceAll(",", ""));
    return Number.isSafeInteger(number) ? { number, prefix: currency[1], suffix: "", grouped: true } : null;
  }
  const match = /^(\d[\d,]*)(%| of \d[\d,]*|\/\d[\d,]*| overdue)?$/.exec(String(value));
  if (!match) return null;
  const number = Number(match[1].replaceAll(",", ""));
  return Number.isSafeInteger(number) ? { number, prefix: "", suffix: match[2] ?? "", grouped: match[1].includes(",") } : null;
}

function AnimatedMetricValue({ value, animateCurrency }: { value: string | number; animateCurrency: boolean }) {
  const [display, setDisplay] = useState<string | number>(value);
  const element = useRef<HTMLSpanElement>(null);
  const current = useRef(0);
  const hasAnimated = useRef(false);

  useEffect(() => {
    const target = countTarget(value, animateCurrency);
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0;
    let observer: IntersectionObserver | undefined;
    const finish = () => {
      cancelAnimationFrame(frame);
      current.current = target?.number ?? 0;
      setDisplay(value);
    };

    if (!target || target.number === 0 || media.matches || document.hidden) {
      frame = requestAnimationFrame(finish);
      return () => cancelAnimationFrame(frame);
    }

    const renderNumber = (number: number) => `${target.prefix}${target.grouped ? number.toLocaleString("en-NG") : number}${target.suffix}`;
    const animate = () => {
      observer?.disconnect();
      const start = hasAnimated.current ? current.current : 0;
      hasAnimated.current = true;
      if (start === target.number) { finish(); return; }
      const startedAt = performance.now();
      const tick = (now: number) => {
        const fraction = Math.min(1, (now - startedAt) / 620);
        const eased = 1 - (1 - fraction) ** 3;
        const next = Math.round(start + (target.number - start) * eased);
        current.current = next;
        setDisplay(renderNumber(next));
        if (fraction < 1) frame = requestAnimationFrame(tick);
        else setDisplay(value);
      };
      frame = requestAnimationFrame(tick);
    };
    const motionChanged = () => { if (media.matches) finish(); };
    media.addEventListener("change", motionChanged);
    if (typeof IntersectionObserver === "undefined" || !element.current) animate();
    else {
      observer = new IntersectionObserver((entries) => {
        if (entries.some((entry) => entry.isIntersecting)) animate();
      }, { threshold: 0.15 });
      observer.observe(element.current);
    }
    return () => {
      observer?.disconnect();
      media.removeEventListener("change", motionChanged);
      cancelAnimationFrame(frame);
    };
  }, [value, animateCurrency]);

  return <><span className="sr-only">{value}</span><span ref={element} aria-hidden="true">{display}</span></>;
}

export function OverviewIconTile({ icon: Icon, tone = "sage" }: { icon: ElementType; tone?: Tone }) {
  return <span className={cn("flex size-10 shrink-0 items-center justify-center rounded-xl", tones[tone].icon)} style={{ boxShadow: "0 7px 18px -6px color-mix(in srgb, currentColor 35%, transparent)" }}><Icon className="size-5" weight="bold" aria-hidden="true" /></span>;
}

function LegacyMetricCard({ label, value, comparison, detail, icon: Icon, tone = "sage", progress, animateCurrency = false, compact, className, readable = false, detailClassName, animate = true, href, onClick, pressed, badge, supportingText }: MetricCardProps) {
  const palette = tones[tone];
  const percent = progress ? Math.max(0, Math.min(100, progress.value)) : 0;
  const content = <>
    <div className="flex items-start justify-between gap-2">
      <span className={cn("pt-0.5 font-semibold text-text-secondary", readable ? "text-sm leading-5" : "text-sm uppercase leading-4 tracking-[0.08em]")}>{label}</span>
      <OverviewIconTile icon={Icon} tone={tone} />
    </div>
    <div className={cn("mt-3 flex flex-wrap items-baseline gap-x-1.5 gap-y-1", !comparison && "justify-between")}><strong className={cn("block break-words font-semibold leading-tight tracking-[-0.045em] tabular-nums text-text-primary", compact ? "text-[1.375rem] sm:text-[1.5rem]" : "text-[1.875rem] sm:text-[2.125rem]")}>{animate ? <AnimatedMetricValue value={typeof value === "number" || typeof value === "string" ? value : ""} animateCurrency={animateCurrency} /> : value}</strong>{comparison && <span className="text-base leading-6 text-text-secondary">of {comparison.total} {comparison.suffix}</span>}{badge && <span className="rounded-full border border-[#cddfea] bg-[#edf5fa] px-2.5 py-1 text-sm font-semibold text-[#446d8b]">{badge}</span>}</div>
    {progress && <div className="mt-3" role="progressbar" aria-label={progress.label} aria-valuenow={percent} aria-valuemin={0} aria-valuemax={100}><div className={cn("h-1.5 overflow-hidden rounded-full", palette.track)}><span className={cn("metric-card-progress block h-full origin-left rounded-full motion-safe:transition-[width] motion-safe:duration-500", palette.fill)} style={{ width: `${percent}%` }} /></div></div>}
    {supportingText && <p className="mt-2 text-sm leading-5 text-text-secondary">{supportingText}</p>}
    {(detail != null || href) && <div className="mt-auto pt-4">
      <div className={cn("flex min-h-10 items-center justify-between gap-2 rounded-xl px-3 py-2.5 font-medium", readable ? "text-sm leading-5" : "text-sm leading-4", palette.footer, detailClassName)}><span>{detail}</span>{(href || onClick) && <ArrowUpRight className="size-4 shrink-0" aria-hidden="true" />}</div>
    </div>}
  </>;
  const cardClass = cn("flex min-w-0 flex-col rounded-2xl border border-border-subtle bg-white p-4 text-left shadow-[0_8px_26px_-23px_rgba(20,45,30,.35)] sm:p-5", animate && "metric-card-enter", (href || onClick) && "transition-[border-color,box-shadow] hover:border-brand-primary/40 hover:shadow-md focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand-primary", onClick && pressed && "border-brand-primary/40 bg-[#f7faf5]", className);
  if (href) return <Link data-stat-card data-stat-label={label} style={{minHeight:130}} href={href} className={cardClass}>{content}</Link>;
  if (onClick) return <button type="button" className={cardClass} aria-pressed={pressed} onClick={onClick}>{content}</button>;
  return <div className={cardClass}>{content}</div>;
}

export function OverviewMetricCard(props: MetricCardProps) {
  if (props.preserveLayout) return <LegacyMetricCard {...props} />;
  const { label, value, comparison, detail, icon: Icon, tone = "sage", progress, supportingText, href, onClick, pressed, clearable = true, className, detailClassName } = props;
  const palette = tones[tone];
  const active = pressed === true;
  const cardClass = cn("relative flex min-h-[130px] min-w-0 flex-col rounded-2xl border border-border-subtle bg-white p-3.5 text-left shadow-[0_7px_24px_-20px_rgba(20,45,30,.3)]", (href || onClick) && "transition-[border-color,box-shadow] hover:border-brand-primary/35 focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-brand-primary", active && "border-[#35ad78] ring-2 ring-[#35ad78]", className);
  const content = <>
    <span className="min-h-4 truncate pr-11 text-xs font-semibold uppercase leading-4 tracking-wide text-text-secondary" title={label}>{label}</span>
    <span aria-hidden="true" className={cn("absolute right-3.5 top-3.5 flex size-8 items-center justify-center rounded-lg", palette.icon)} style={{boxShadow:"0 6px 14px -5px color-mix(in srgb,currentColor 40%,transparent)"}}><Icon className="size-[18px]" weight="bold" /></span>
    <div className="mt-1 flex min-w-0 flex-wrap items-baseline gap-x-1.5 text-[26px] font-semibold leading-8 tracking-tight tabular-nums"><span className="inline-flex min-w-0 flex-wrap items-center gap-1 break-words">{value}</span>{comparison && <span className="text-sm font-normal tracking-normal text-text-secondary">of {comparison.total} {comparison.suffix}</span>}</div>
    {supportingText && <p className="truncate text-xs leading-4 text-text-secondary" title={supportingText}>{supportingText}</p>}
    {progress && <div role="progressbar" aria-label={progress.label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.max(0, Math.min(100, progress.value))} className={cn("mt-1 h-1 overflow-hidden rounded-full", palette.track)}><span className={cn("block h-full rounded-full transition-[width]", palette.fill)} style={{width:`${Math.max(0,Math.min(100,progress.value))}%`}} /></div>}
    {detail != null && <span className="mt-auto block pt-2"><span className={cn("flex min-h-8 items-center justify-between gap-2 rounded-xl px-2.5 py-1.5 text-sm font-medium leading-5",palette.footer,detailClassName)}><span className="min-w-0">{detail}</span>{active && clearable ? <X className="size-4 shrink-0" aria-label="Clear filter" /> : (href || onClick) && <ArrowUpRight className="size-4 shrink-0" aria-hidden="true" />}</span></span>}
  </>;
  if (href) return <Link data-stat-card data-stat-label={label} style={{minHeight:130}} href={href} className={cardClass}>{content}</Link>;
  if (onClick) return <button data-stat-card data-stat-label={label} style={{minHeight:130}} type="button" onClick={onClick} aria-pressed={pressed} className={cardClass}>{content}</button>;
  return <section data-stat-card data-stat-label={label} style={{minHeight:130}} className={cardClass}>{content}</section>;
}
