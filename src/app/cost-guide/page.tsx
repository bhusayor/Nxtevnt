import type { Metadata } from "next";
import { CostGuidePage } from "@/components/landing/cost-guide-page";

export const metadata: Metadata = { title: { absolute: "Event cost guide | NXTEVNT" }, description: "Estimate event costs in Nigeria by city, guest count and service level. Compare budget ranges and download a starting worksheet." };
export default function Page() { return <CostGuidePage />; }
