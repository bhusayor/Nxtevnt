"use client";

import * as Dialog from "@radix-ui/react-dialog";
import Link from "next/link";
import { useState } from "react";
import { ArrowRight, BriefcaseBusiness, CalendarDays, HeartHandshake, X } from "@/components/ui/icons";
import { budgetRoleLabels, budgetRoles, stageStartingBudget, type StartingBudget } from "@/lib/starting-budget";
import { formatCostRange } from "./public-cost-estimate";
import landing from "./landing.module.css";
import styles from "./cost-guide-page.module.css";

const roleDetails = {
  planner: { icon: CalendarDays, description: "Plan events and manage client budgets." },
  client: { icon: HeartHandshake, description: "Plan your event and keep track of costs." },
  vendor: { icon: BriefcaseBusiness, description: "Showcase your services and work with planners." },
};

export function SaveStartingBudget({ budget }: { budget: StartingBudget }) {
  const [error, setError] = useState("");

  return <Dialog.Root onOpenChange={() => setError("")}>
    <Dialog.Trigger asChild><button type="button" className={styles.saveBudget}>Save this as a starting budget</button></Dialog.Trigger>
    <Dialog.Portal>
      <Dialog.Overlay className={styles.budgetOverlay} />
      <Dialog.Content className={`${landing.page} ${styles.budgetDialog}`}>
        <Dialog.Close asChild><button type="button" className={styles.budgetClose} aria-label="Close account options"><X aria-hidden="true" /></button></Dialog.Close>
        <Dialog.Title>Save your starting budget</Dialog.Title>
        <Dialog.Description>Create a NXTEVNT account to keep this estimate in your workspace.</Dialog.Description>
        <div className={styles.budgetPreview}>
          <strong>{formatCostRange(budget)}</strong>
          <span>{budget.level} · {budget.eventType} in {budget.city} · {budget.guests.toLocaleString("en-NG")} guests</span>
        </div>
        <div className={styles.budgetRoles}>
          {budgetRoles.map(role => {
            const Icon = roleDetails[role].icon;
            return <Link key={role} href={`/signup?starting-budget=${role}`} onClick={event => {
              try { stageStartingBudget(role, budget); }
              catch { event.preventDefault(); setError("This browser couldn’t keep the estimate. You can download it from the Cost Guide."); }
            }}>
              <span className={styles.budgetRoleIcon}><Icon aria-hidden="true" /></span>
              <span><strong>{budgetRoleLabels[role]}</strong><small>{roleDetails[role].description}</small></span>
              <ArrowRight aria-hidden="true" className={styles.budgetRoleArrow} />
            </Link>;
          })}
        </div>
        {error && <p role="alert" className={styles.budgetError}>{error}</p>}
      </Dialog.Content>
    </Dialog.Portal>
  </Dialog.Root>;
}
