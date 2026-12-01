import type { Metadata } from "next";
import { LandingPage } from "@/components/landing/landing-page";

const title = "NXTEVNT | Event planning software";
const description = "Manage event budgets, vendor bookings and RSVPs in one place with NXTEVNT.";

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
