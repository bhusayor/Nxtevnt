"use client";

import { ArrowRight, Mail, WhatsApp } from "@/components/ui/icons";
import { Tooltip } from "@/components/ui/tooltip";

export function AttentionContactActions({ name, links, kind, onOpen }: { name: string; links: { whatsapp?: string | null; email?: string | null }; kind: "inquiry" | "reply"; onOpen: () => void }) {
  const contact = links.whatsapp || links.email;
  const Icon = links.whatsapp ? WhatsApp : Mail;
  const button = "flex size-9 shrink-0 items-center justify-center rounded-lg border border-border-subtle bg-white text-text-primary hover:bg-background-subtle";
  return <div className="ml-auto flex shrink-0 items-center gap-2">
    {contact && <Tooltip content={links.whatsapp ? "Open WhatsApp" : "Send email"}><a href={contact} aria-label={`${links.whatsapp ? "WhatsApp" : "Email"} ${name}`} target={links.whatsapp ? "_blank" : undefined} rel="noopener noreferrer" className={button}><Icon className={links.whatsapp ? "size-5 text-[#22a366]" : "size-5"} /></a></Tooltip>}
    <Tooltip content={`View ${kind}`}><button type="button" className={button} aria-label={`View ${kind}: ${name}`} onClick={onOpen}><ArrowRight className="size-5" /></button></Tooltip>
  </div>;
}
