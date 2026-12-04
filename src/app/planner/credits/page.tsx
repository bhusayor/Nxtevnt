import type { Metadata } from "next";
import { CreditsPage } from "@/components/planner/credits-page";
import { creditReturnPath } from "@/lib/credit-return";

export const metadata: Metadata = { title: "Credits", description: "Review your NXTEVNT Planner credits." };

export default async function Page({ searchParams }: PageProps<"/planner/credits">) {
  const { tab, returnTo } = await searchParams;
  return <CreditsPage initialView={tab === "buy" ? "buy" : tab === "history" ? "history" : "overview"} returnTo={creditReturnPath(returnTo)} />;
}
