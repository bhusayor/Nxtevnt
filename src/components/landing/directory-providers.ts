"use client";

import { usePlannerProfile } from "@/lib/planner-business";
import { validTypicalFee, type PlannerProfile } from "@/lib/planner-profile-types";
import { publicDirectoryVendors } from "@/lib/public-directory";
import { profileUnavailable } from "@/lib/profile-availability";
import { usePlannerEvents } from "@/lib/planner-events";
import { vendorPresentation } from "@/lib/vendor-presentation";

const vendors = publicDirectoryVendors.map(vendor => ({
  id: vendor.id,
  type: "vendors" as const,
  pro: false,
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
  availability: undefined,
  serviceCities: [vendor.city.trim()],
  availableWeekdays: vendor.availableWeekdays,
}));

export function plannerPackageStartingPrice(packages: PlannerProfile["packages"]) {
  const prices = packages
    .map(item => item.currency === "NGN" ? Number(item.price) : 0)
    .filter(price => Number.isFinite(price) && price > 0);
  return prices.length ? Math.min(...prices) : undefined;
}

function directoryCity(value: string) {
  const parts = value.split(",").map(part => part.trim()).filter(Boolean);
  if (parts.length === 1) return parts[0];
  // Existing profiles may save a district before the city and country.
  return parts.at(-2) ?? "";
}

export function useDirectoryProviders() {
  const planner = usePlannerProfile();
  const events = usePlannerEvents();
  const typicalFees = (planner.typicalFees ?? []).filter(validTypicalFee);
  const cityFilter = directoryCity(planner.location);
  const reviews = planner.reviews.filter(review => review.status !== "Disputed");
  const rating = reviews.length
    ? reviews.reduce((sum, review) => sum + review.rating, 0) / reviews.length
    : undefined;
  const packages = planner.packages.filter(item => item.title.trim());

  return [{
    id: `planner:${planner.slug}`,
    type: "planners" as const,
    pro: Boolean(planner.pro),
    name: planner.brand,
    services: [...new Set([...planner.specialties, ...typicalFees.map(fee => fee.type)])],
    city: planner.location,
    serviceCities: [...new Set([cityFilter, ...(planner.serviceCities ?? []).map(directoryCity)])],
    cityFilter,
    cover: planner.banner || "/images/landing/audiences/planner.webp",
    logo: planner.logo,
    description: "From the first conversation to the final detail.",
    href: `/planners/${encodeURIComponent(planner.slug)}`,
    rating,
    clientRating: rating,
    plannerRating: undefined,
    price: plannerPackageStartingPrice(packages),
    tier: undefined,
    packages,
    typicalFees,
    availability: planner.booking.showAvailability ? profileUnavailable(planner.booking, events) : undefined,
    availableWeekdays: undefined,
  }, ...vendors];
}
