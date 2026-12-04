"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Check } from "@/components/ui/icons";
import { cn } from "@/lib/utils/cn";

export type QuoteNotice = { message: string; undo?: () => void };

export function QuoteChangeNotice({ notice, onChange, inline = false }: { notice: QuoteNotice | null; onChange: (next: QuoteNotice | null) => void; inline?: boolean }) {
  const [error, setError] = useState<{ notice: QuoteNotice; message: string }>();
  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => onChange(null), notice.undo ? 9000 : 5000);
    return () => window.clearTimeout(timer);
  }, [notice, onChange]);
  if (!notice) return null;
  const feedback = error?.notice === notice ? error.message : undefined;
  return <div role={feedback ? "alert" : "status"} className={cn("flex flex-wrap items-center gap-2 rounded-xl border border-[#cadccf] bg-[#f4faf4] p-3", !inline && "fixed inset-x-3 bottom-4 z-[65] mx-auto max-w-md shadow-lg")}>
    <Check className="size-4 shrink-0 text-brand-primary" aria-hidden="true" />
    <span className="min-w-0 flex-1 text-sm font-medium">{feedback || notice.message}</span>
    {notice.undo && !feedback && <Button size="sm" type="button" variant="outline" onClick={() => {
      try { notice.undo?.(); onChange({ message: "Change undone." }); }
      catch (problem) { setError({ notice, message: problem instanceof Error ? problem.message : "The change couldn’t be undone." }); }
    }}>Undo</Button>}
    <Button size="sm" type="button" variant="ghost" onClick={() => onChange(null)}>Dismiss</Button>
  </div>;
}
