import type { Metadata } from "next";
import { CostGuidePage } from "@/components/landing/cost-guide-page";

export const metadata: Metadata = { title: { absolute: "Event cost guide | NXTEVNT" }, description: "Explore event cost categories, compare vendor quotes and try a simple event budget worksheet." };
export default function Page() { return <CostGuidePage />; }
