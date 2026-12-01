import type { Metadata } from "next";
import { InformationPage } from "@/components/landing/information-page";
export const metadata: Metadata = { title: { absolute: "Privacy notice | NXTEVNT" }, robots: { index: false, follow: true } };
export default function Page() { return <InformationPage kind="privacy" />; }
