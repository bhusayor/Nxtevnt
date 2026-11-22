"use client";
import { useState } from "react";
import Link from "next/link";
import { ArrowRight, CheckCircle2, BookOpenText } from "@/components/ui/icons";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";
import { usePlannerEvents } from "@/lib/planner-events";
import { useBusinessWorkspace, updateBusinessWorkspace } from "@/lib/planner-business-workspace";
import { guideHref, guideLessons, guideLevels, guideLevelLessons, isGuideLevelComplete, nextGuideLevel, type GuideLevel, type GuideLesson } from "@/lib/planner-guide";
import { BusinessHeader, businessPanel } from "./business-ui";
import { cn } from "@/lib/utils/cn";
import { GuideLessonDialog } from "./guide-lesson-dialog";
import { guideVideos } from "@/lib/planner-guide-media";
import { GuideLevelComplete } from "./guide-level-complete";
export function BusinessGuide() {
  const events = usePlannerEvents(), store = useBusinessWorkspace();
  const [selected, setSelected] = useState<GuideLesson | null>(null), [eventId, setEventId] = useState(""), [error, setError] = useState("");
  const [chosenLevel, setChosenLevel] = useState<GuideLevel | null>(null), [completedLevel, setCompletedLevel] = useState<GuideLevel | null>(null);
  const currentLevel = chosenLevel || guideLevels.find(level => !isGuideLevelComplete(level, store.lessons)) || "Pro";
  const levelLessons = guideLevelLessons(currentLevel);
  const plans = events.filter(event => event.stage !== "prospect" && !event.cancelledAt), active = eventId || plans[0]?.id || "";
  const journey = ["create", "client", "team", "notes", "budget", "invoice", "tasks", "design", "vendors", "files", "guests", "agenda", "control", "reviews"].map(id => guideLessons.find(lesson => lesson.id === id)!);
  const complete = (id: string) => store.lessons.includes(id);
  function mark(id: string) {
    try {
      let newlyCompleted: GuideLevel | null = null;
      updateBusinessWorkspace(current => {
        const lessons = current.lessons.includes(id) ? current.lessons.filter(value => value !== id) : [...current.lessons, id];
        const level = guideLessons.find(lesson => lesson.id === id)?.level;
        if (level && !isGuideLevelComplete(level, current.lessons) && isGuideLevelComplete(level, lessons)) newlyCompleted = level;
        return { ...current, lessons };
      });
      setError("");
      if (newlyCompleted) { setChosenLevel(newlyCompleted); setSelected(null); setCompletedLevel(newlyCompleted); }
    } catch { setError("Your lesson progress couldn’t be saved."); }
  }
  function finishLevel(level: GuideLevel) {
    if (isGuideLevelComplete(level, store.lessons)) { setSelected(null); setCompletedLevel(level); }
    else setSelected(guideLevelLessons(level).find(lesson => !complete(lesson.id)) || null);
  }
  function continueLevel() {
    const next = completedLevel && nextGuideLevel(completedLevel);
    setCompletedLevel(null);
    if (next) { setChosenLevel(next); const lessons = guideLevelLessons(next); setSelected(lessons.find(lesson => !complete(lesson.id)) || lessons[0]); }
  }

  return <div className="mx-auto max-w-7xl space-y-6"><BusinessHeader title="Your NXTEVNT guide" description="One event, start to finish. Learn the next step, then take it in your own workspace." action={<div className="w-60"><Select ariaLabel="Guide event" value={active || undefined} onValueChange={setEventId} placeholder="Choose an event" options={plans.map(event => ({ value: event.id, label: event.name }))} /></div>} />
    <section className="overflow-hidden rounded-2xl border border-[#e4dfcc] bg-linear-to-br from-[#fffcf4] via-white to-[#f3f8f1] p-5 sm:p-7"><div className="flex items-start justify-between gap-3"><div><p className="text-[10px] font-semibold uppercase tracking-[.16em] text-[#a08345]">The whole picture</p><h2 className="mt-2 text-xl font-semibold tracking-tight">One event, thoughtfully connected.</h2><p className="mt-2 text-xs leading-6 text-text-secondary">Each step takes you to its page. Choose an event above for links into that event’s workspace.</p></div><BookOpenText className="hidden size-9 shrink-0 text-[#a5b791] sm:block" /></div><div className="mt-6 grid grid-cols-2 gap-2 md:grid-cols-4 xl:grid-cols-7">{journey.map((lesson, index) => <Link key={lesson.id} href={guideHref(lesson, active)} className="group flex min-h-20 items-center gap-3 rounded-xl border border-[#e6e7d8] bg-white/90 p-3 transition hover:border-[#a1b298] hover:shadow-sm"><span className={cn("flex size-7 shrink-0 items-center justify-center rounded-full text-[10px] font-semibold", complete(lesson.id) ? "bg-[#e3f1e6] text-[#397b50]" : "bg-[#f5f2e7] text-[#9f8550]")}>{complete(lesson.id) ? <CheckCircle2 className="size-4" /> : String(index + 1).padStart(2, "0")}</span><span className="min-w-0 flex-1 text-[11px] font-medium leading-5">{lesson.title}</span><ArrowRight className="size-3 shrink-0 text-text-tertiary transition group-hover:translate-x-0.5" /></Link>)}</div></section>
    <div className="flex items-end justify-between gap-3"><div><p className="text-[10px] font-semibold uppercase tracking-[.15em] text-text-tertiary">Learn as you plan</p><h2 className="mt-2 text-xl font-semibold">Choose your level</h2></div><p className="text-xs text-text-tertiary">{store.lessons.filter(id => guideLessons.some(lesson => lesson.id === id)).length} of {guideLessons.length} lessons complete</p></div>
    <div className="grid gap-3 sm:grid-cols-3" aria-label="Guide levels">{guideLevels.map((level, index) => { const lessons = guideLevelLessons(level), done = lessons.filter(lesson => complete(lesson.id)).length; return <button key={level} type="button" aria-pressed={currentLevel === level} onClick={() => setChosenLevel(level)} className={cn("flex items-center gap-3 rounded-2xl border p-4 text-left transition", currentLevel === level ? "border-[#9bb58c] bg-[#f1f7eb] shadow-sm" : "border-border-subtle bg-white hover:border-[#b6c5ac]")}><span className="flex size-12 shrink-0 items-center justify-center rounded-full p-1" style={{ background: `conic-gradient(${index === 0 ? "#588c70" : index === 1 ? "#c3a566" : "#8b80aa"} ${done / 5 * 360}deg, #edf0e9 0deg)` }}><span className="flex size-full items-center justify-center rounded-full bg-white text-xs font-semibold">{done}/5</span></span><span><span className="block text-[9px] uppercase tracking-wide text-text-tertiary">Level {index + 1}</span><span className="mt-1 block text-base font-semibold">{level}</span><span className="mt-0.5 block text-[10px] text-text-tertiary">{done === lessons.length ? "Completed" : currentLevel === level ? "You’re here" : `${lessons.length} lessons`}</span></span></button>; })}</div>
    <section className={cn(businessPanel, "overflow-hidden")}><div className="flex flex-wrap items-center justify-between gap-3 border-b border-border-subtle p-5"><div><p className="text-[10px] uppercase tracking-wide text-text-tertiary">Your current level</p><h3 className="mt-1 text-lg font-semibold">{currentLevel}</h3></div>{isGuideLevelComplete(currentLevel, store.lessons) && <Button size="sm" variant="outline" onClick={() => finishLevel(currentLevel)}>View level completion</Button>}</div><div className="divide-y divide-border-subtle">{levelLessons.map((lesson, index) => <button key={lesson.id} type="button" onClick={() => setSelected(lesson)} className="flex w-full items-center gap-4 px-5 py-4 text-left hover:bg-[#fafbf7]"><span className={cn("flex size-8 shrink-0 items-center justify-center rounded-full border text-xs", complete(lesson.id) ? "border-[#93b69e] bg-[#eff7ed] text-success" : "border-border-default text-text-tertiary")}>{complete(lesson.id) ? <CheckCircle2 className="size-4" /> : index + 1}</span><span className="min-w-0 flex-1"><span className="block text-sm font-semibold">{lesson.title}</span><span className="mt-1 block text-xs leading-5 text-text-tertiary">{lesson.detail}</span></span><span className="flex shrink-0 items-center gap-2 text-[11px] font-medium text-brand-primary"><span className="hidden sm:block">{guideVideos[lesson.id] ? "Watch lesson" : "Preview lesson"}</span><ArrowRight className="size-4" /></span></button>)}</div></section>{error && <p role="alert" className="text-xs text-error">{error}</p>}
    {selected && <GuideLessonDialog key={selected.id} lesson={selected} eventId={active} completed={store.lessons} onToggle={mark} onSelect={setSelected} onFinishLevel={finishLevel} onClose={() => setSelected(null)} error={error} />}

    {completedLevel && <GuideLevelComplete level={completedLevel} onContinue={continueLevel} onClose={() => setCompletedLevel(null)} />}
  </div>;
}
