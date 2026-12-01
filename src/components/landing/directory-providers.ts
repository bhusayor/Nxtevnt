"use client";

import { usePlannerProfile } from "@/lib/planner-business";
import { publicDirectoryVendors } from "@/lib/public-directory";
import { vendorPresentation } from "@/lib/vendor-presentation";

const vendors = publicDirectoryVendors.map(vendor => ({
  id: vendor.id,
  type: "vendors" as const,
  name: vendor.name,
  services: vendor.categories,
  city: vendor.city,
  cityFilter: vendor.city.trim(),
  href: `/vendors/${encodeURIComponent(vendor.id)}`,
  ...vendorPresentation(vendor),
  rating: vendor.rating,
  plannerRating: vendor.rating,
  clientRating: vendor.clientRating,
  tier: vendor.tier,
  price: vendor.currency === "NGN" ? vendor.price : undefined,
  blockedDates: undefined,
  availableWeekdays: vendor.availableWeekdays,
}));

export function useDirectoryProviders() {
  const planner = usePlannerProfile();
  const locationParts = planner.location.split(",").map(part => part.trim());
  const cityFilter = locationParts.filter(part => part && part.toLowerCase() !== "nigeria").at(-1) ?? "";
  const rating = planner.reviews.length
    ? planner.reviews.reduce((sum, review) => sum + review.rating, 0) / planner.reviews.length
    : undefined;
  const prices = planner.packages
    .filter(item => item.currency === "NGN")
    .map(item => Number(item.price))
    .filter(price => Number.isFinite(price) && price > 0);

  return [{
    id: `planner:${planner.slug}`,
    type: "planners" as const,
    name: planner.brand,
    services: planner.specialties,
    city: planner.location,
    cityFilter,
    cover: planner.banner || "/images/landing/audiences/planner.webp",
    logo: planner.logo,
    description: "From the first conversation to the final detail.",
    href: `/planners/${encodeURIComponent(planner.slug)}`,
    rating,
    clientRating: rating,
    plannerRating: undefined,
    price: prices.length ? Math.min(...prices) : undefined,
    tier: undefined,
    blockedDates: planner.booking.showAvailability ? planner.booking.blockedDates : undefined,
    availableWeekdays: undefined,
  }, ...vendors];
}
