"use client";

import { useEffect, useMemo } from "react";
import { getAreaAccess } from "@/lib/event-access";
import { guestAccessCapabilities, guestWorkspaceData } from "@/lib/event-guests";
import { processGuestSchedules } from "@/lib/guest-message-scheduling";
import { processInvoiceReminders, useInvoiceReminders } from "@/lib/invoice-reminders";
import { budgetToday } from "@/lib/planner-budget";
import { businessViewer } from "@/lib/planner-business-workspace";
import { refundCreditUse, spendCreditsForGuestMessage } from "@/lib/planner-credits";
import { earningsBalanceRows } from "@/lib/planner-earnings";
import { getPlannerEventById, updatePlannerEvent, useBrowserReady, usePlannerEvents } from "@/lib/planner-events";
import { useStandaloneInvoices } from "@/lib/planner-invoices";

function processEventMessages(eventId: string, now: string) {
  const event = getPlannerEventById(eventId);
  if (!event?.guestWorkspace || event.cancelledAt || getAreaAccess(event, "planner", "guests") !== "full") return;

  const workspace = guestWorkspaceData(event.guestWorkspace);
  if (!guestAccessCapabilities(workspace.clientAccessLevel ?? 3).sendMessages) return;
  if (!workspace.scheduledMessages?.some(message => message.status === "scheduled" && Date.parse(message.scheduledFor) <= Date.parse(now))) return;

  const charges: string[] = [];
  try {
    updatePlannerEvent(eventId, latest => ({
      ...latest,
      guestWorkspace: processGuestSchedules(guestWorkspaceData(latest.guestWorkspace), window.location.origin, eventId, now, credits => {
        const charge = spendCreditsForGuestMessage(latest.id, latest.name, credits);
        if (charge) charges.push(charge.id);
        return Boolean(charge);
      }, latest),
    }));
  } catch {
    for (const id of charges) refundCreditUse(id);
  }
}

export function PlannerMessageSchedules() {
  const ready = useBrowserReady();
  const events = usePlannerEvents();
  const standalone = useStandaloneInvoices();
  const reminders = useInvoiceReminders();
  const balances = useMemo(() => earningsBalanceRows(events, standalone), [events, standalone]);

  useEffect(() => {
    if (!ready) return;
    const scheduled = events.filter(event => event.guestWorkspace?.scheduledMessages?.some(message => message.status === "scheduled"));
    const remindersEnabled = Object.values(reminders).some(reminder => reminder.enabled);
    if (!scheduled.length && !remindersEnabled) return;

    let active = true;
    function process() {
      if (!active || businessViewer() !== "owner") return;
      const now = new Date().toISOString();
      for (const event of scheduled) processEventMessages(event.id, now);
      if (remindersEnabled) processInvoiceReminders(balances, budgetToday());
    }

    function tick() {
      if (navigator.locks) {
        void navigator.locks.request("nxtevnt-planner-message-schedules", { ifAvailable: true }, lock => {
          if (lock) process();
        }).catch(() => { /* Retry on the next tick. */ });
      } else {
        try { process(); } catch { /* Retry on the next tick. */ }
      }
    }

    tick();
    const timer = window.setInterval(tick, 15_000);
    return () => { active = false; window.clearInterval(timer); };
  }, [ready, events, balances, reminders]);

  return null;
}
