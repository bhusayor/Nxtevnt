"use client";
import type { ReactNode } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { BedDouble, Globe2, Shirt, X } from "@/components/ui/icons";
import { cn } from "@/lib/utils/cn";
import { formatBudgetMoney } from "@/lib/planner-budget";
import { serviceStatusLabel, type GuestServiceKind } from "@/lib/guest-services";
export const serviceIcons = { "aso-ebi": Shirt, accommodation: BedDouble, "visa-travel": Globe2 };
export const serviceTones = { "aso-ebi": "bg-[#f7eee3] text-[#986b32]", accommodation: "bg-[#edf2f9] text-[#567799]", "visa-travel": "bg-[#eeedf7] text-[#746490]" };
export function ServiceDialog({ title, description, children, onClose, wide = false, contentClassName, bodyClassName, footer, covered = false, onCloseAutoFocus }: {
  title: string;
  description?: string;
  children: ReactNode;
  onClose: () => void;
  wide?: boolean;
  contentClassName?: string;
  bodyClassName?: string;
  footer?: ReactNode;
  covered?: boolean;
  onCloseAutoFocus?: (event: Event) => void;
}) {
  return <Dialog.Root open onOpenChange={open => { if (!open) onClose(); }}>
    <Dialog.Portal>
      <Dialog.Overlay className={cn("fixed inset-0 z-[70] bg-[#152d23]/50 backdrop-blur-[2px]", covered && "invisible")} />
      <Dialog.Content
        {...(description ? {} : { "aria-describedby": undefined })}
        className={cn("fixed left-1/2 top-1/2 z-[71] flex max-h-[90dvh] w-[calc(100vw-2rem)] min-w-0 -translate-x-1/2 -translate-y-1/2 flex-col overflow-hidden rounded-2xl border border-border-subtle bg-white shadow-2xl focus:outline-none",
          wide ? "max-w-3xl" : "max-w-lg", covered && "invisible", contentClassName)}
        onCloseAutoFocus={onCloseAutoFocus}>
        <header className="flex shrink-0 items-start justify-between gap-4 border-b border-border-subtle px-4 py-4 sm:px-6 sm:py-5">
          <div className="min-w-0">
            <Dialog.Title className="break-words text-xl font-semibold tracking-tight">{title}</Dialog.Title>
            {description && <Dialog.Description className="mt-1 break-words text-sm leading-6 text-text-secondary">{description}</Dialog.Description>}
          </div>
          <Dialog.Close asChild><button type="button" aria-label="Close dialog" className="flex size-9 shrink-0 items-center justify-center rounded-lg text-text-secondary hover:bg-background-subtle"><X className="size-4" /></button></Dialog.Close>
        </header>
        <div className={cn("min-h-0 overflow-y-auto p-6", bodyClassName)}>{children}</div>
        {footer && <footer className="shrink-0 border-t border-border-subtle bg-white px-4 py-3 sm:px-6">{footer}</footer>}
      </Dialog.Content>
    </Dialog.Portal>
  </Dialog.Root>;
}
export function ServiceMetric({label,value,detail,kind}: {label:string;value:ReactNode;detail?:string;kind?:GuestServiceKind}) { const Icon=serviceIcons[kind||"aso-ebi"];return <div className="min-w-0 rounded-2xl border border-border-subtle bg-white p-5"><div className="flex items-center justify-between gap-3"><p className="text-xs font-medium text-text-secondary">{label}</p><span className={cn("flex size-8 items-center justify-center rounded-lg",serviceTones[kind||"aso-ebi"])}><Icon className="size-4"/></span></div><div className="mt-4 text-2xl font-semibold tabular-nums tracking-tight">{value}</div>{detail&&<p className="mt-2 text-xs leading-5 text-text-tertiary">{detail}</p>}</div>; }
export function ServiceStatus({status}: {status:string}) { return <span className={cn("inline-flex rounded-full px-2.5 py-1 text-[11px] font-semibold",status==="Cancelled"?"bg-[#f2f3f3] text-text-tertiary":["Confirmed","Collected","Completed","Fine"].includes(status)?"bg-[#e8f5ec] text-[#34704c]":"bg-[#fff4df] text-[#96702f]")}>{serviceStatusLabel(status)}</span>; }
export function ServiceMoney({amounts}: {amounts:Record<string,number>}) { const entries=Object.entries(amounts);return entries.length?<span className="inline-flex flex-wrap gap-x-3 gap-y-1">{entries.map(([currency,amount])=><span key={currency}>{formatBudgetMoney(amount,currency)}</span>)}</span>:<span>—</span>; }
export const serviceField="min-h-10 w-full rounded-xl border border-border-default bg-white px-3 text-sm text-text-primary outline-none focus:border-brand-primary focus:ring-2 focus:ring-brand-primary/10";
