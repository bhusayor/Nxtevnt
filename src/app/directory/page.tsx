import type { Metadata } from "next";
import { Suspense } from "react";
import { DirectoryPage } from "@/components/landing/directory-page";
import { plannerServiceLevels } from "@/lib/planner-profile-types";

export const metadata: Metadata = { title: { absolute: "Find planners & vendors | NXTEVNT Directory" }, description: "Explore planners and vendors, browse their services and find the people for your next event." };

type DirectorySearch = Promise<{ type?: string | string[]; level?: string | string[] }>;

async function DirectoryWithFilters({ searchParams }: { searchParams: DirectorySearch }) {
  const { type, level } = await searchParams;
  const startingType = type === "planners" || type === "vendors" ? type : "all";
  const startingLevel = startingType === "planners" && typeof level === "string"
    ? plannerServiceLevels.find(option => option.toLowerCase() === level.toLowerCase())
    : undefined;
  return <DirectoryPage key={`${startingType}:${startingLevel ?? "any"}`} startingType={startingType} startingLevel={startingLevel} />;
}

export default function Page({ searchParams }: { searchParams: DirectorySearch }) {
  return <Suspense fallback={<DirectoryPage />}><DirectoryWithFilters searchParams={searchParams} /></Suspense>;
}
