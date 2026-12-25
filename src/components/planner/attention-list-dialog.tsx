"use client";

import * as Dialog from "@radix-ui/react-dialog";
import { useState } from "react";
import { X } from "@/components/ui/icons";
import { AttentionTaskTable } from "./attention-task-table";
import { AttentionActionRow } from "./attention-action-row";
import { InquiryList } from "./inquiry-list";
import type { AttentionItem, AttentionTab } from "./attention-queue-items";
import { cn } from "@/lib/utils/cn";
import { AttentionPagination } from "./attention-pagination";
import { AttentionPaymentTable } from "./attention-payment-table";

export { VendorReplyDialog } from "./vendor-reply-dialog";

export function AttentionListDialog({ open, title, description, items, tab, onClose, onOpen, onComplete, undoAction }: { open: boolean; title: string; description: string; items: AttentionItem[]; tab: AttentionTab; onClose: () => void; onOpen: (item: AttentionItem) => void; onComplete: (item: AttentionItem) => void; undoAction?: () => void }) {
  const [requestedPage, setPage] = useState(1);
  const page = Math.min(requestedPage, Math.max(1, Math.ceil(items.length / 10)));
  const rows = items.slice((page - 1) * 10, page * 10);
  return <Dialog.Root open={open} onOpenChange={(value) => { if (!value) { setPage(1); onClose(); } }}><Dialog.Portal><Dialog.Overlay className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm" /><Dialog.Content className={cn("fixed left-1/2 top-1/2 z-50 flex max-h-[85dvh] w-[calc(100vw-2rem)] -translate-x-1/2 -translate-y-1/2 flex-col overflow-hidden rounded-2xl bg-white", tab === "inquiries" || tab === "payments" || tab === "tasks" ? "max-w-6xl" : "max-w-2xl")}><header className="flex items-start justify-between gap-3 border-b border-border-subtle p-5"><div><Dialog.Title className="text-lg font-semibold">{title}</Dialog.Title><Dialog.Description className="mt-2 text-sm leading-6 text-text-secondary">{description}</Dialog.Description></div><Dialog.Close aria-label="Close all attention items" className="flex size-9 shrink-0 items-center justify-center rounded-full hover:bg-background-subtle"><X className="size-5" /></Dialog.Close></header>{tab === "tasks" && undoAction && <div role="status" className="mx-5 my-3 flex items-center gap-3 rounded-lg bg-[#edf6ef] px-3 py-2 text-sm text-brand-primary">Task completed.<button type="button" onClick={undoAction} className="min-h-9 rounded-lg px-2 font-semibold underline underline-offset-2">Undo</button></div>}<div className="min-h-0 overflow-y-auto px-5">{rows.length ? tab === "inquiries" ? <InquiryList items={rows} onOpen={onOpen} /> : tab === "tasks" ? <AttentionTaskTable items={rows} onOpen={onOpen} onComplete={onComplete} /> : tab === "payments" ? <AttentionPaymentTable items={rows} onOpen={onOpen} /> : <div className="relative overflow-x-auto"><div className="min-w-[780px] divide-y divide-border-subtle">{rows.map(item => <AttentionActionRow key={item.id} item={item} tab={tab} onOpen={onOpen} />)}</div></div> : <p className="py-10 text-sm leading-6 text-text-secondary">Nothing waiting in this view.</p>}</div><div className="border-t border-border-subtle"><AttentionPagination total={items.length} page={page} onPage={setPage} /></div></Dialog.Content></Dialog.Portal></Dialog.Root>;
}
