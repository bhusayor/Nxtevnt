import type { Metadata } from "next";
import { LandingPage } from "@/components/landing/landing-page";

const title = "NXTEVNT | Event planning for planners, clients, vendors and guests";
const description = "Explore the NXTEVNT workspaces. Manage events as a planner, review designs as a client and share your services as a vendor or RSVP as a guest.";

export const metadata: Metadata = {
  metadataBase: new URL("https://thenxtevnt.com"),
  title: { absolute: title },
  description,
  openGraph: {
    title, description, type: "website",
    images: [{ url: "/images/auth/nigerian-wedding-party.jpg", width: 1800, height: 1350, alt: "Guests celebrating together" }],
  },
};

export default function Home() {
  return <LandingPage />;
}
