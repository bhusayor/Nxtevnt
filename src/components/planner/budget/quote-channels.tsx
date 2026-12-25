import { Handshake, Mail, MessageSquareText, MoreHorizontal, Phone, Smartphone, WhatsApp } from "@/components/ui/icons";
import { quoteChannels, type QuoteChannel } from "@/lib/event-quotes";
import { vendorContactLinks } from "@/lib/budget-vendor-contact";
import { cn } from "@/lib/utils/cn";

const channelIcons = {
  WhatsApp, Email: Mail, Call: Phone, "In person": Handshake, "In app": MessageSquareText, SMS: Smartphone, Other: MoreHorizontal,
};
const pill = "inline-flex w-fit items-center gap-1.5 rounded-full border border-border-subtle bg-white px-2.5 text-sm font-medium text-text-secondary";
const interactivePill = "min-h-9 transition-colors hover:border-brand-primary/40 hover:bg-background-subtle focus-visible:outline-2 focus-visible:outline-brand-primary";

export function QuoteChannelTag({ channel }: { channel: QuoteChannel | "SMS" }) {
  const Icon = channelIcons[channel];
  return <span className={cn(pill, "py-1")}><Icon className="size-3.5 shrink-0" aria-hidden="true" />{channel}</span>;
}

export function QuoteChannelPicker({ label, value, onChange, channels = quoteChannels }: {
  label: string; value: QuoteChannel; onChange: (channel: QuoteChannel) => void; channels?: readonly QuoteChannel[];
}) {
  return <fieldset className="min-w-0">
    <legend className="mb-2 text-sm font-medium text-text-primary">{label}</legend>
    <div className="flex flex-wrap gap-2">
      {channels.map(channel => {
        const Icon = channelIcons[channel];
        return <button key={channel} type="button" aria-pressed={value === channel} onClick={() => onChange(channel)}
          className={cn(pill, interactivePill, "px-3", value === channel && "border-brand-primary/35 bg-[#eaf3ed] font-semibold text-brand-primary")}>
          <Icon className="size-4 shrink-0" aria-hidden="true" />{channel}
        </button>;
      })}
    </div>
  </fieldset>;
}

export function QuoteContactPills({ vendor, phone, whatsappNumber, email, message }: {
  vendor: string; phone?: string; whatsappNumber?: string; email?: string; message?: string;
}) {
  const whatsappPhone = (whatsappNumber || phone || "").trim().replace(/[()\s-]/g, "").replace(/^0(?=\d{10}$)/, "+234");
  const { whatsapp, call } = vendorContactLinks({ name: vendor, phone: phone ?? "", whatsapp: whatsappPhone, email: email ?? "" });
  const address = email?.trim();
  const mail = address && /^[\w.!#$%&'*+/=^_`{|}~-]+@[\w.-]+\.[A-Za-z]{2,}$/.test(address)
    ? `mailto:${encodeURIComponent(address)}${message ? `?body=${encodeURIComponent(message)}` : ""}`
    : undefined;
  const methods = [
    { channel: "WhatsApp", href: whatsapp ? (message ? `${whatsapp}?text=${encodeURIComponent(message)}` : whatsapp) : message ? `https://wa.me/?text=${encodeURIComponent(message)}` : null },
    { channel: "Call", href: call },
    { channel: "Email", href: mail },
  ] as const;
  return <>{methods.map(({ channel, href }) => {
    const Icon = channelIcons[channel];
    return href && <a key={channel} href={href} aria-label={`${channel} ${vendor}`}
      target={channel === "WhatsApp" ? "_blank" : undefined} rel={channel === "WhatsApp" ? "noopener noreferrer" : undefined}
      className={cn(pill, interactivePill, "px-3 text-brand-primary")}>
      <Icon className="size-4 shrink-0" aria-hidden="true" />{channel}
    </a>;
  })}</>;
}
