"use client";

import { useState, type FormEvent } from "react";
import { usePathname } from "next/navigation";
import * as Dialog from "@radix-ui/react-dialog";
import { MessageSquareText, X } from "@/components/ui/icons";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Select } from "@/components/ui/select";
import { cn } from "@/lib/utils/cn";

export function BetaFeedback({ collapsed = false }: { collapsed?: boolean }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [body, setBody] = useState("");
  const [kind, setKind] = useState("Suggestion");
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  if (process.env.NEXT_PUBLIC_BETA_FEEDBACK_ENABLED === "false") return null;
  const report = () => `NXTEVNT beta feedback\n${kind}\nPage: ${pathname}\n\n${body.trim()}`;
  async function submit(event: FormEvent) {
    event.preventDefault(); setError(""); setNotice("");
    try {
      await navigator.clipboard.writeText(report());
      setNotice("Feedback copied. Paste it into your conversation with the beta team.");
    } catch { setError("Copy is unavailable. Use Download feedback and share the file with the beta team."); }
  }
  function download() {
    const url = URL.createObjectURL(new Blob([report()], { type: "text/plain;charset=utf-8" }));
    const link = document.createElement("a"); link.href = url; link.download = "nxtevnt-beta-feedback.txt"; link.click(); URL.revokeObjectURL(url);
    setNotice("Feedback downloaded and ready to share with the beta team.");
  }
  return <Dialog.Root open={open} onOpenChange={setOpen}><Dialog.Trigger asChild><button type="button" title="Beta feedback" aria-label="Beta feedback" className={cn("flex min-h-10 w-full items-center gap-2 rounded-xl border border-[#dfdfca] bg-[#fcfaf0] px-3 py-2 text-xs font-semibold text-[#796433] hover:bg-[#f8f2de]", collapsed && "justify-center px-0")}><MessageSquareText className="size-4 shrink-0" /><span className={collapsed ? "sr-only" : undefined}>Beta feedback</span></button></Dialog.Trigger><Dialog.Portal><Dialog.Overlay className="fixed inset-0 z-[60] bg-black/40 backdrop-blur-[2px]" /><Dialog.Content className="fixed left-1/2 top-1/2 z-[60] max-h-[90dvh] w-[calc(100vw-2rem)] max-w-lg -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl"><header className="flex items-start justify-between gap-3"><div><Dialog.Title className="text-lg font-semibold">Help shape NXTEVNT</Dialog.Title><Dialog.Description className="mt-2 text-sm leading-6 text-text-secondary">Found a problem or have an idea? Prepare a report to share with the beta team.</Dialog.Description></div><Dialog.Close asChild><button type="button" aria-label="Close beta feedback" className="flex size-8 shrink-0 items-center justify-center rounded-lg hover:bg-background-subtle"><X className="size-4" /></button></Dialog.Close></header><form onSubmit={event => void submit(event)} className="mt-5 space-y-4"><Select label="Feedback type" value={kind} onValueChange={setKind} options={["Suggestion", "Bug report", "Something I like"].map(value => ({ value, label: value }))} /><Textarea label="Your feedback" required rows={5} maxLength={5000} value={body} onChange={event => setBody(event.target.value)} placeholder="What happened? What would make this better?" /><p className="text-xs text-text-tertiary">Page included: {pathname}</p>{notice && <p role="status" className="text-sm text-brand-primary">{notice}</p>}{error && <p role="alert" className="text-sm text-error">{error}</p>}<div className="flex flex-wrap justify-end gap-2"><Button type="button" variant="outline" disabled={!body.trim()} onClick={download}>Download feedback</Button><Button type="submit" disabled={!body.trim()}>Copy feedback to share</Button></div></form></Dialog.Content></Dialog.Portal></Dialog.Root>;
}
