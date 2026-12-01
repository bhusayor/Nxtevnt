import type { Metadata } from "next";
import { PricingPage } from "@/components/landing/pricing-page";

export const metadata: Metadata = {
  title: { absolute: "Pricing | NXTEVNT" },
  description: "See what’s included for clients, planners and vendors, and compare example event credit bundles.",
};

export default function Page() {
  return <PricingPage />;
}
