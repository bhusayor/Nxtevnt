import type { SavedVendor } from "./planner-business-workspace";
import { directoryPreview } from "./planner-vendors";

const additionalVendors: SavedVendor[] = [
  { id: "directory-ounje", name: "Ounje Lagos Catering", categories: ["Catering"], city: "Lagos", currency: "NGN", phone: "", email: "", instagram: "", preferred: false, directory: true },
  { id: "directory-soundcity", name: "SoundCity", categories: ["Sound", "DJ"], city: "Abuja", currency: "NGN", phone: "", email: "", instagram: "", preferred: false, directory: true },
];

export type DirectoryTier = "standard" | "premium" | "elite";

const demoVendorDetails: Record<string, {
  rating: number;
  clientRating: number;
  tier: DirectoryTier;
  availableWeekdays: number[];
}> = {
  "directory-ounje": { rating: 4.8, clientRating: 4.6, tier: "premium", availableWeekdays: [0, 3, 4, 5, 6] },
  "directory-soundcity": { rating: 4.7, clientRating: 4.5, tier: "standard", availableWeekdays: [0, 5, 6] },
  "directory-eden": { rating: 4.9, clientRating: 4.8, tier: "elite", availableWeekdays: [1, 2, 3, 4, 5, 6] },
  "directory-ndudi": { rating: 4.7, clientRating: 4.5, tier: "standard", availableWeekdays: [0, 1, 2, 3, 4, 5] },
  "directory-sugar": { rating: 4.8, clientRating: 4.9, tier: "premium", availableWeekdays: [0, 2, 3, 4, 5, 6] },
};

export const publicDirectoryVendors = [...additionalVendors, ...directoryPreview].map(vendor => ({
  ...vendor,
  ...demoVendorDetails[vendor.id],
}));
