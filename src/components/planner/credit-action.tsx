"use client";

import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { ArrowRight, Wallet } from "@/components/ui/icons";
import { creditAmount } from "@/lib/planner-credits";
import { cn } from "@/lib/utils/cn";

export function CreditCost({ required, balance, detail, className }: {
  required: number;
  balance: number;
  detail?: string;
  className?: string;
}) {
  const short = balance < required;
  return <div aria-live="polite" className={cn("flex items-start gap-2.5 rounded-xl border px-3 py-2.5 text-sm", short ? "border-[#efd6bd] bg-[#fff8ed] text-[#724818]" : "border-border-subtle bg-surface-subtle text-text-primary", className)}>
    <Wallet className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
    <div>
      {short && <p className="font-semibold">Not enough credits</p>}
      <p className="tabular-nums">Uses {creditAmount(required)} <span aria-hidden="true">·</span> {creditAmount(balance)} available</p>
      {detail && <p className="mt-0.5 text-xs opacity-85">{detail}</p>}
    </div>
  </div>;
}

export function BuyCreditsButton({ returnTo, prepare, size = "md", onError }: {
  returnTo: string;
  prepare?: () => void;
  size?: "sm" | "md";
  onError: (message: string) => void;
}) {
  const router = useRouter();
  return <Button type="button" size={size} trailingIcon={<ArrowRight className="size-4" aria-hidden="true" />} onClick={() => {
    try { prepare?.(); }
    catch { onError("Your draft could not be saved in this browser. Try again before leaving."); return; }
    router.push(`/planner/credits?tab=buy&returnTo=${encodeURIComponent(returnTo)}`);
  }}>Buy credits</Button>;
}
