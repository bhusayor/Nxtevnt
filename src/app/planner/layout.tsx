import type { ReactNode } from "react";
import { Suspense } from "react";

import { PlannerShell } from "@/components/planner/planner-shell";
import { PlannerMessageSchedules } from "@/components/planner/planner-message-schedules";

export default function PlannerLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={<div className="app-canvas min-h-screen" />}>
      <PlannerShell><PlannerMessageSchedules />{children}</PlannerShell>
    </Suspense>
  );
}
