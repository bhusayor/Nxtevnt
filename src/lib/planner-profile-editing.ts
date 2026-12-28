import { cleanTypicalFee, validTypicalFee, normalizeInstagram, type PlannerProfile } from "@/lib/planner-profile-types";

export type ProfileEditSection = "Business info" | "Portfolio" | "Services" | "Booking";
export const profileSlug = (value: string) => value.trim().toLowerCase().replace(/[^a-z0-9-]+/g, "-").replace(/-+/g, "-").replace(/^-|-$/g, "");

export const profileCardFields = {
  identity: ["brand", "slug", "banner", "logo"],
  about: ["about", "tagline", "yearStarted"],
  specialties: ["specialties"],
  location: ["location", "travel", "serviceCities", "coverage"],
  contact: ["instagram", "email", "phone", "website"],
  fees: ["typicalFees"],
  package: ["packages"],
  "rate-create": ["rateCard"],
  "rate-upload": ["rateCard"],
  consultation: ["consultation"],
  booking: ["booking"],
  portfolio: ["portfolioFolders", "galleryOrder"],
} as const satisfies Record<string, readonly (keyof PlannerProfile)[]>;
export type ProfileSaveCard = keyof typeof profileCardFields;

export function prepareProfileForSave(draft: PlannerProfile, card?: ProfileSaveCard): { profile: PlannerProfile; error?: undefined; section?: undefined } | { error: string; section: ProfileEditSection; profile?: undefined } {
  const profile: PlannerProfile = {
    ...draft, brand: draft.brand.trim(), slug: profileSlug(draft.slug), about: draft.about.trim(), location: draft.location.trim(), coverage: draft.coverage.trim(), instagram: normalizeInstagram(draft.instagram), email: draft.email.trim(), phone: draft.phone.trim(), website: draft.website.trim(),
    portfolioFolders: draft.portfolioFolders.map((folder) => ({ ...folder, title: folder.title.trim(), description: folder.description.trim(), photos: folder.photos.map((photo) => ({ ...photo, title: photo.title.trim() })) })),
    ...(draft.typicalFees && { typicalFees: draft.typicalFees.map(cleanTypicalFee) }),
    packages: draft.packages.map((item) => ({ ...item, title: item.title.trim(), description: item.description.trim() })),
    rateCard: { ...draft.rateCard, lines: draft.rateCard.lines.map((line) => ({ ...line, title: line.title.trim(), description: line.description.trim() })) },
  };
  const validates = (...fields: (keyof PlannerProfile)[]) => !card || fields.some(field => (profileCardFields[card] as readonly (keyof PlannerProfile)[]).includes(field));
  const fail = (error: string, section: ProfileEditSection = "Business info") => ({ error, section });
  if (validates("yearStarted") && profile.yearStarted && (!/^\d{4}$/.test(profile.yearStarted) || Number(profile.yearStarted) < 1900 || Number(profile.yearStarted) > new Date().getFullYear())) return fail("Enter a valid year started.");
  if (validates("brand") && !profile.brand) return fail("Add your brand name before saving.");
  if (validates("slug") && (profile.slug.length < 3 || profile.slug.length > 40)) return fail("Choose a profile link with 3–40 letters, numbers or hyphens.");
  if (validates("slug") && ["planner", "login", "signup", "terms", "api"].includes(profile.slug)) return fail("Choose another profile link name.");
  if (validates("email") && profile.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(profile.email)) return fail("Enter a valid business email address.");
  if (validates("instagram") && profile.instagram && !/^[a-zA-Z0-9._]{1,30}$/.test(profile.instagram)) return fail("Enter a valid Instagram username or profile link.");
  if (validates("phone") && profile.phone && !/^\+?[\d\s()-]{7,25}$/.test(profile.phone)) return fail("Enter a valid contact number.");
  if (validates("website") && profile.website && !/^https?:\/\/[^\s.]+\.[^\s]+$/i.test(profile.website)) return fail("Enter a full website address, including https://.");
  if (validates("portfolioFolders") && profile.portfolioFolders.some((folder) => !folder.title)) return fail("Give every portfolio event a name.", "Portfolio");
  if (validates("typicalFees") && profile.typicalFees?.some(fee => !validTypicalFee(fee))) return fail("Enter a minimum and maximum for each fee range. An average must fall within the range.", "Services");
  if (validates("packages") && profile.packages.some((item) => !item.title)) return fail("Give every package a name, or remove the unused package.", "Services");
  if (validates("rateCard") && profile.rateCard.mode === "create" && profile.rateCard.lines.some((line) => !line.title)) return fail("Give each rate card service a name, or remove the unused service.", "Services");
  const money = [...(validates("packages") ? profile.packages.map(item => item.price) : []), ...(validates("rateCard") && profile.rateCard.mode === "create" ? profile.rateCard.lines.map(line => line.price) : []), ...(validates("consultation") ? [profile.consultation.price] : [])];
  if (money.some((value) => value && !/^\d{1,13}(\.\d{1,2})?$/.test(value))) return fail("Enter valid prices with up to two decimal places.", "Services");
  return { profile };
}

/** Validate one card and persist only its changed fields. Other drafts stay untouched. */
export function prepareProfileCardPatch(draft: PlannerProfile, baseline: PlannerProfile, card: ProfileSaveCard) {
  const result = prepareProfileForSave(draft, card);
  if (!result.profile) return { error: result.error, section: result.section };
  const changed = profileCardFields[card].filter(key => draft[key] !== baseline[key]);
  const patch = Object.fromEntries(changed.map(key => [key, result.profile[key]])) as Partial<PlannerProfile>;
  return { patch };
}
