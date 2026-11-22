"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import type { QuestionnaireSection } from "@/lib/planner-events";
import { cn } from "@/lib/utils/cn";

export function QuestionnaireSections({ sections, renderSection, sectionMeta, controls }: { sections: QuestionnaireSection[]; renderSection: (section: QuestionnaireSection) => ReactNode; sectionMeta?: (section: QuestionnaireSection) => ReactNode; controls?: ReactNode }) {
  const content = useRef<HTMLDivElement>(null), [active, setActive] = useState("");
  const sectionKey = sections.map(section => section.id).join("|");
  useEffect(() => {
    let frame = 0;
    const update = () => {
      const nodes = Array.from(content.current?.querySelectorAll<HTMLElement>("[data-questionnaire-section]") || []);
      const current = nodes.filter(node => node.getBoundingClientRect().top <= 150).at(-1) || nodes[0];
      if (current) setActive(current.dataset.questionnaireSection || "");
    };
    const schedule = () => { cancelAnimationFrame(frame); frame = requestAnimationFrame(update); };
    schedule(); window.addEventListener("scroll", schedule, true); window.addEventListener("resize", schedule);
    return () => { cancelAnimationFrame(frame); window.removeEventListener("scroll", schedule, true); window.removeEventListener("resize", schedule); };
  }, [sectionKey]);
  function goTo(id: string) {
    setActive(id);
    const node = Array.from(content.current?.querySelectorAll<HTMLElement>("[data-questionnaire-section]") || []).find(node => node.dataset.questionnaireSection === id);
    node?.scrollIntoView({ block: "start", behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" });
  }
  return <div className="grid items-start gap-5 lg:grid-cols-[210px_minmax(0,1fr)]">
    <aside className="space-y-3 lg:sticky lg:top-24"><nav aria-label="Questionnaire sections" className="max-h-[70dvh] space-y-1 overflow-y-auto rounded-xl border border-border-subtle bg-white p-2">{sections.map(section => <button key={section.id} type="button" aria-current={(active || sections[0]?.id) === section.id ? "location" : undefined} onClick={() => goTo(section.id)} className={cn("flex min-h-11 w-full items-start justify-between gap-2 rounded-lg px-3 py-3 text-left text-xs", (active || sections[0]?.id) === section.id ? "bg-[#edf5ef] font-semibold text-brand-primary" : "text-text-secondary hover:bg-background-subtle")}><span className="min-w-0 break-words">{section.title || "Untitled section"}</span>{sectionMeta && <span className="shrink-0 text-[11px] text-text-tertiary">{sectionMeta(section)}</span>}</button>)}</nav>{controls}</aside>
    <div ref={content} className="min-w-0 space-y-5">{sections.map(section => <section key={section.id} data-questionnaire-section={section.id} className="scroll-mt-32 overflow-hidden rounded-xl border border-border-subtle bg-white"><header className="flex items-center justify-between gap-3 border-b border-border-subtle bg-[#f8faf6] px-5 py-4"><h3 className="text-sm font-semibold">{section.title || "Untitled section"}</h3>{sectionMeta && <span className="text-xs text-text-tertiary">{sectionMeta(section)}</span>}</header>{renderSection(section)}</section>)}</div>
  </div>;
}
