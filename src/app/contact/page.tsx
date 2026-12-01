import type { Metadata } from "next";
import { ContactPage } from "@/components/landing/information-page";
export const metadata: Metadata = { title: { absolute: "Contact & help | NXTEVNT" }, description: "Find help with NXTEVNT accounts, invitations and planning." };
export default function Page() { return <ContactPage />; }
