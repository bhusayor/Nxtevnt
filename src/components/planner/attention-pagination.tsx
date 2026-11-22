import { Button } from "@/components/ui/button";

export function AttentionPagination({ total, page, onPage }: { total: number; page: number; onPage: (page: number) => void }) {
  const pages = Math.max(1, Math.ceil(total / 10));
  return <nav aria-label="Attention pages" className="flex flex-wrap items-center justify-between gap-3 px-5 py-3 text-xs sm:px-6"><p className="text-text-secondary">{total ? `${(page - 1) * 10 + 1}–${Math.min(page * 10, total)} of ${total}` : "0 items"}</p>{pages > 1 && <div className="flex items-center gap-2"><Button type="button" size="sm" variant="outline" disabled={page <= 1} onClick={() => onPage(page - 1)}>Previous</Button><span className="tabular-nums">{page} / {pages}</span><Button type="button" size="sm" variant="outline" disabled={page >= pages} onClick={() => onPage(page + 1)}>Next</Button></div>}</nav>;
}
