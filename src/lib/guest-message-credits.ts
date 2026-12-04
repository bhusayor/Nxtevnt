import type { GuestMessageChannel } from "./event-guests";

export function guestMessageCreditCost(deliveries: readonly { channel: GuestMessageChannel }[]) {
  return deliveries.filter(({ channel }) => channel !== "Email").length / 100;
}
