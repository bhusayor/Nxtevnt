import type { Metadata } from "next";
import { BlogIndex } from "@/components/landing/blog";

export const metadata: Metadata = {
  title: { absolute: "Event planning guides | NXTEVNT Blog" },
  description: "Practical guides to event budgets, vendor bookings and guest RSVPs.",
};

export default function Page() {
  return <BlogIndex />;
}
