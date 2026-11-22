"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { ArrowUp, Plus } from "@/components/ui/icons";
import { answerProductQuestion, questions, type HelpReply } from "./product-help";
import styles from "./landing.module.css";

const categories = ["All questions", "Getting started", "Planning together", "Pricing"];

type Exchange = { id: number; question: string; reply: HelpReply };

export function LandingFaq() {
  const [category, setCategory] = useState("All questions");
  const [draft, setDraft] = useState("");
  const [open, setOpen] = useState<string | null>("start");
  const [conversation, setConversation] = useState<Exchange[]>([]);
  const transcript = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const visible = questions.filter(item => category === "All questions" || item.category === category);

  function send(text: string) {
    const question = text.trim();
    if (!question) return;
    setConversation(current => {
      const last = current.at(-1);
      return [...current.slice(-29), { id: (last?.id ?? 0) + 1, question, reply: answerProductQuestion(question, last?.reply) }];
    });
    setDraft("");
    input.current?.focus({ preventScroll: true });
    requestAnimationFrame(() => {
      if (transcript.current) transcript.current.scrollTop = transcript.current.scrollHeight;
    });
  }

  return <div className={styles.faqLayout}>
    <header className={styles.faqIntro} data-reveal><p className={styles.eyebrow}>FAQs</p><h2>Questions, answered.</h2><p>Browse common questions or ask Nimi below.</p></header>
    <div className={styles.faqSurface} data-reveal>
      <div className={styles.faqCategories} aria-label="FAQ topics">{categories.map(item => <button type="button" aria-pressed={category === item} onClick={() => { setCategory(item); setOpen(null); }} key={item}>{item}</button>)}</div>
      <div className={styles.faqList}>{visible.map(item => <article className={styles.faqItem} data-open={open === item.id} key={item.id}>
        <h3><button type="button" id={`question-${item.id}`} aria-expanded={open === item.id} aria-controls={`answer-${item.id}`} onClick={() => setOpen(open === item.id ? null : item.id)}>{item.title}<Plus aria-hidden="true" /></button></h3>
        <div id={`answer-${item.id}`} role="region" aria-labelledby={`question-${item.id}`} className={styles.faqAnswer} inert={open !== item.id} aria-hidden={open !== item.id}><div><p>{item.answer}</p></div></div>
      </article>)}</div>
      <div className={styles.helpChat}>
        <form className={styles.helpComposer} onSubmit={event => { event.preventDefault(); send(draft); }}>
          <input ref={input} type="text" aria-label="Ask Nimi a question about NXTEVNT" placeholder="Ask Nimi about NXTEVNT…" enterKeyHint="send" maxLength={500} value={draft} onChange={event => setDraft(event.target.value)} />
          {draft.trim() && <button type="submit" aria-label="Send question to Nimi"><ArrowUp aria-hidden="true" /></button>}
        </form>
        <div ref={transcript} className={styles.helpTranscript} role="log" aria-label="Conversation with Nimi" aria-live="polite" tabIndex={conversation.length ? 0 : undefined} hidden={!conversation.length}>
          {conversation.map(exchange => <div className={styles.helpExchange} key={exchange.id}>
            <p className={styles.helpQuestion}><span className={styles.srOnly}>You: </span>{exchange.question}</p>
            <div className={styles.helpReply}><strong>Nimi</strong><p>{exchange.reply.answer}</p>{exchange.reply.links.map(link => <Link key={link.href} href={link.href}>{link.label}</Link>)}</div>
          </div>)}
        </div>
        {conversation.length > 0 && <div className={styles.helpActions}>
          <button type="button" onClick={() => { setConversation([]); setDraft(""); input.current?.focus(); }}>New chat</button>
        </div>}
      </div>
    </div>
  </div>;
}
