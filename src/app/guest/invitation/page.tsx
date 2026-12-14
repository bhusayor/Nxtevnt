import type { Metadata } from "next";
import { InvitationPlayback } from "@/components/planner/animated-invitation";

export const metadata: Metadata = { title: "Invitation", robots: { index: false, follow: false } };

export default function InvitationPage() {
  return <InvitationPlayback />;
}
