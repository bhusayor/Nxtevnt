"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { ArrowUp, Plus } from "@/components/ui/icons";
import { answerProductQuestion, costGuideQuestions, questions, type HelpReply } from "./product-help";
import styles from "./landing.module.css";

const featuredIds = ["client-pricing", "start", "vendor-access", "events", "expiry"];

type Exchange = { id: number; question: string; reply: HelpReply };

export function LandingFaq({ page = "home" }: { page?: "home" | "pricing" | "cost-guide" } = {}) {
  const costGuide = page === "cost-guide";
  const [draft, setDraft] = useState("");
  const [open, setOpen] = useState<string | null>(costGuide ? costGuideQuestions[0].id : "start");
  const [conversation, setConversation] = useState<Exchange[]>([]);
  const transcript = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const visible = costGuide ? costGuideQuestions : featuredIds.map(id => questions.find(item => item.id === id)!);

  function helpHref(href: string) {
    if (page === "home" || !href.startsWith("#")) return href;
    if (costGuide && ["#cost-estimate", "#compare-levels", "#budget-worksheet"].includes(href)) return href;
    return page === "pricing" && href === "#pricing" ? "#pricing-planners" : `/${href}`;
  }

  function send(text: string) {
    const question = text.trim();
    if (!question) return;
    setConversation(current => {
      const last = current.at(-1);
      return [...current.slice(-29), { id: (last?.id ?? 0) + 1, question, reply: answerProductQuestion(question, last?.reply, costGuide ? "cost-guide" : undefined) }];
    });
    setDraft("");
    input.current?.focus({ preventScroll: true });
    requestAnimationFrame(() => {
      if (transcript.current) transcript.current.scrollTop = transcript.current.scrollHeight;
    });
  }

  return <div className={styles.faqLayout}>
    <header className={styles.faqIntro} data-reveal>
      <p className={styles.eyebrow}>Questions</p>
      <h2>{costGuide ? "Cost guide FAQs" : "Before you start."}</h2>
      <p>{costGuide ? "About estimates, budgets and vendor quotes." : "A few things you might be wondering."}</p>
    </header>
    <div className={styles.faqSurface} data-reveal>

      <div className={styles.faqList}>{visible.map(item => <article className={styles.faqItem} data-open={open === item.id} key={item.id}>
        <h3><button type="button" id={`question-${item.id}`} aria-expanded={open === item.id} aria-controls={`answer-${item.id}`} onClick={() => setOpen(open === item.id ? null : item.id)}>{item.title}<Plus aria-hidden="true" /></button></h3>
        <div id={`answer-${item.id}`} role="region" aria-labelledby={`question-${item.id}`} className={styles.faqAnswer} inert={open !== item.id} aria-hidden={open !== item.id}><div><p>{item.answer}</p></div></div>
      </article>)}</div>
      <div className={styles.helpChat}>
        <form className={styles.helpComposer} onSubmit={event => { event.preventDefault(); send(draft); }}>
          <input ref={input} type="text" aria-label={costGuide ? "Ask Nimi about event costs" : "Ask Nimi a question about NXTEVNT"} placeholder={costGuide ? "Ask Nimi about event costs…" : "Ask Nimi about NXTEVNT…"} enterKeyHint="send" maxLength={500} value={draft} onChange={event => setDraft(event.target.value)} />
          {draft.trim() && <button type="submit" aria-label="Send question to Nimi"><ArrowUp aria-hidden="true" /></button>}
        </form>
        <div ref={transcript} className={styles.helpTranscript} role="log" aria-label="Conversation with Nimi" aria-live="polite" tabIndex={conversation.length ? 0 : undefined} hidden={!conversation.length}>
          {conversation.map(exchange => <div className={styles.helpExchange} key={exchange.id}>
            <p className={styles.helpQuestion}><span className={styles.srOnly}>You: </span>{exchange.question}</p>
            <div className={styles.helpReply}><strong>Nimi</strong><p>{exchange.reply.answer}</p>{exchange.reply.links.map(link => <Link key={link.href} href={helpHref(link.href)}>{link.label}</Link>)}</div>
          </div>)}
        </div>
        {conversation.length > 0 && <div className={styles.helpActions}>
          <button type="button" onClick={() => { setConversation([]); setDraft(""); input.current?.focus(); }}>New chat</button>
        </div>}
      </div>
    </div>
  </div>;
}
