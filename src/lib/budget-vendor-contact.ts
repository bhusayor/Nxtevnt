import type { BudgetItem } from "./planner-budget";
import type { PlannerVendorReply } from "./planner-vendor-replies";

export function budgetVendorContact(item: BudgetItem, replies: readonly PlannerVendorReply[]) {
  if (item.vendorContact) return item.vendorContact;
  const reply = replies.find(reply => reply.eventId === item.eventId && (item.sourceVendorReplyId ? reply.id === item.sourceVendorReplyId : reply.vendor.trim().toLowerCase() === item.vendor.trim().toLowerCase()));
  return { name: "", phone: reply?.phone || "", whatsapp: reply?.phone || "", email: reply?.email || "" };
}

export function vendorContactLinks(contact: NonNullable<BudgetItem["vendorContact"]>) {
  const phone = contact.phone.trim().replace(/^00/, "+").replace(/[^+\d]/g, "");
  const whatsapp = (contact.whatsapp || contact.phone).trim().replace(/^00/, "+").replace(/[^+\d]/g, "");
  return {
    call: /^\+?\d{7,15}$/.test(phone) ? `tel:${phone}` : null,
    whatsapp: /^\+?[1-9]\d{9,14}$/.test(whatsapp) ? `https://wa.me/${whatsapp.replace(/^\+/, "")}` : null,
  };
}
