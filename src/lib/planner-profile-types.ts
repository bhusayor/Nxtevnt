export type ProfileCurrency = "NGN" | "USD" | "GBP" | "EUR";
export type ProfilePhoto = { id: string; src: string; title: string };
export const profileEventTypes = ["Wedding", "Corporate", "Party", "Other"] as const;
export type ProfileEventType = typeof profileEventTypes[number];
export type TypicalFee = { type: ProfileEventType; min: string; max: string; average?: string; currency: ProfileCurrency };
export const profileDesigns = ["standard", "scroll", "tabbed"] as const;
export type ProfileDesign = typeof profileDesigns[number];
export type PortfolioFolder = { id: string; title: string; description: string; cover: string; photos: ProfilePhoto[]; eventId?: string; type?: string; city?: string; year?: string };

export const profilePortfolioLimits = (pro?: boolean) => ({ events: 5, photos: pro ? 15 : 5 });
export function portfolioPhotos(folder: PortfolioFolder) {
  if (!folder.cover || folder.photos.some(photo => photo.src === folder.cover)) return folder.photos;
  return [{ id: `cover:${folder.id}`, src: folder.cover, title: folder.title }, ...folder.photos];
}
export function removePortfolioPhoto(folder: PortfolioFolder, id: string) {
  const current = portfolioPhotos(folder);
  const removed = current.find(photo => photo.id === id);
  const photos = current.filter(photo => photo.id !== id);
  return { ...folder, photos, cover: removed?.src === folder.cover ? photos[0]?.src || "" : folder.cover };
}
export function publicPortfolio(profile: PlannerProfile) {
  const limits = profilePortfolioLimits(profile.pro);
  const events = profile.portfolioFolders.filter(folder => portfolioPhotos(folder).length).slice(0, limits.events);
  let extraPhotos = limits.photos - events.length;
  return events.map(folder => {
    const photos = portfolioPhotos(folder);
    const cover = photos.find(photo => photo.src === folder.cover);
    const chosen = (cover ? [cover, ...photos.filter(photo => photo !== cover)] : photos).slice(0, 1 + extraPhotos);
    extraPhotos -= chosen.length - 1;
    return { ...folder, cover: chosen[0]?.src || "", photos: chosen };
  });
}

export function profileGallery(profile: PlannerProfile) {
  const photos = publicPortfolio(profile).flatMap(folder => folder.photos.map(photo => ({
    ...photo, key: `${folder.id}/${photo.id}`, eventId: folder.id, eventTitle: folder.title,
  })));
  const order = profile.galleryOrder ?? [];
  const positions = new Map(order.map((key, index) => [key, index]));
  return photos.sort((a, b) => (positions.get(a.key) ?? order.length) - (positions.get(b.key) ?? order.length));
}

export function cleanTypicalFee(fee: TypicalFee): TypicalFee {
  const clean = (value: string) => value.trim().replace(/,/g, "");
  return { ...fee, min: clean(fee.min), max: clean(fee.max), average: fee.average ? clean(fee.average) : undefined };
}

export function validTypicalFee(fee: TypicalFee) {
  const { min, max, average } = fee;
  const money = /^\d{1,13}(\.\d{1,2})?$/;
  return profileEventTypes.includes(fee.type) && money.test(min) && money.test(max)
    && Number(max) >= Number(min)
    && (!average || money.test(average) && Number(average) >= Number(min) && Number(average) <= Number(max));
}

export function normalizePortfolioFolders(value: unknown, legacyPhotos?: unknown): PortfolioFolder[] {
  const photos = (items: unknown): ProfilePhoto[] => Array.isArray(items) ? items.filter((item): item is ProfilePhoto => Boolean(item && typeof item.id === "string" && typeof item.src === "string" && item.src)).map((item) => ({ id: item.id, src: item.src, title: typeof item.title === "string" ? item.title : "" })) : [];
  if (Array.isArray(value)) return value.filter((item) => item && typeof item.id === "string").map((item) => {
    const images = photos(item.photos);
    return { id: item.id, title: typeof item.title === "string" && item.title.trim() ? item.title : "Untitled event", description: typeof item.description === "string" ? item.description : "", cover: typeof item.cover === "string" && item.cover ? item.cover : images[0]?.src || "", photos: images, eventId: typeof item.eventId === "string" ? item.eventId : undefined, type: typeof item.type === "string" ? item.type : undefined, city: typeof item.city === "string" ? item.city : undefined, year: typeof item.year === "string" ? item.year : undefined };
  });
  const previous = photos(legacyPhotos);
  return previous.length ? [{ id: "portfolio-previous-work", title: "Previous work", description: "", cover: previous[0].src, photos: previous }] : [];
}
export const plannerServiceLevels = ["Standard", "Premium", "Luxury"] as const;
export type PlannerServiceLevel = typeof plannerServiceLevels[number];
export type ProfilePackage = { id: string; title: string; description: string; currency: ProfileCurrency; price: string; startingFrom: boolean; serviceLevel?: PlannerServiceLevel };
export type RateCardLine = { id: string; title: string; description: string; price: string; unit: string };
export type ProfileDocument = { id: string; name: string; type: string; size: number };
export type PlannerBankAccount = { id: string; currency: ProfileCurrency; bank: string; number: string; name: string; verification: "preview" | "manual" | "pending" | "verified"; isDefault?: boolean };
export type ConsultationSettings = { enabled: boolean; duration: 30 | 60; location: "video" | "phone" | "in-person"; address: string; paid: boolean; currency: ProfileCurrency; price: string; bankAccountId: string };
export type CustomProfileBooking = { id: string; date: string; title: string };
export type BookingSettings = { requestToBook: boolean; instantBook: boolean; deposit: 25 | 50 | 100; cancellation: string; terms: string; showAvailability: boolean; blockedDates: string[]; customBookings?: CustomProfileBooking[]; maxPerDay?: number; bufferBefore?: number; bufferAfter?: number };
export const reviewCriteria = ["Value", "Quality", "On time", "Communication", "Professionalism"] as const;
export type ReviewRatings = Record<typeof reviewCriteria[number], number>;
export const reviewStatuses = ["Pending", "Verified by planner", "Disputed"] as const;
export type ProfileReview = { id: string; author: string; rating: number; body: string; createdAt: string; eventId?: string; eventName?: string; eventType?: ProfileEventType; eventDate?: string; services?: string[]; ratings?: ReviewRatings; status?: typeof reviewStatuses[number]; reply?: string; disputeReason?: string };
export type ProfileMetric = { id: string; type: "view" | "contact" | "portfolio"; at: string };
export type PlannerProfile = {
  accountPreferences?: { loginEmail?: string; passwordChangedAt?: string; twoFactor?: boolean; emailNotifications?: boolean; phoneNotifications?: boolean; mainNotificationChannel?: "phone" | "email" };
  tagline?: string; yearStarted?: string;
  brand: string; location: string; coverage: string; instagram: string; specialties: string[]; about: string;
  slug: string; email: string; phone: string; website: string; banner: string; logo: string;
  portfolio: ProfilePhoto[]; portfolioFolders: PortfolioFolder[]; galleryOrder?: string[]; packages: ProfilePackage[];
  rateCard: { mode: "upload" | "create"; currency: ProfileCurrency; document: ProfileDocument | null; lines: RateCardLine[]; note: string };
  consultation: ConsultationSettings; accounts: PlannerBankAccount[]; booking: BookingSettings; reviews: ProfileReview[];
  travel?: boolean; serviceCities?: string[]; typicalFees?: TypicalFee[];
  country?: string; timeZone?: string; defaultCurrency?: ProfileCurrency;
  recordingRegion?: string; nimiTone?: "warm" | "brief";
  pro?: boolean; design?: ProfileDesign; backgroundVideo?: ProfileDocument | null;
  brandingWaitlist?: { email: string; joinedAt: string };
};

export function profileCoverage(profile: PlannerProfile) {
  if (!profile.serviceCities && profile.travel === undefined) return profile.coverage;
  const cities = profile.serviceCities ?? (profile.coverage ? [profile.coverage] : []);
  return [...cities, ...(profile.travel ? ["Willing to travel"] : [])].join(" · ");
}

export function profileEventType(value = ""): ProfileEventType {
  return /wedd|bridal/i.test(value) ? "Wedding" : /corporate|business|conference/i.test(value) ? "Corporate" : /part|birth|anniversar/i.test(value) ? "Party" : "Other";
}

export const samplePlannerProfile: PlannerProfile = {
  brand: "Amara & Co. Events", location: "Lekki, Lagos, Nigeria", coverage: "Lagos, Abuja & destination celebrations", instagram: "amara.events.example",
  specialties: ["Wedding", "Corporate", "Private parties"],
  about: "We plan celebrations that feel like you. From intimate gatherings to beautifully considered weddings and brand experiences, we bring the people, details and moving parts together with a calm, personal approach.",
  slug: "amara-co-events", email: "hello@amaraevents.example", phone: "", website: "", banner: "/images/design-system/event-garden-reception.png", logo: "",
  portfolio: [], portfolioFolders: [],
  packages: [
    { id: "sample-wedding", title: "The wedding edit", description: "Full planning, vendor coordination and thoughtful support from the first conversation to the last guest.", currency: "NGN", price: "1500000", startingFrom: true, serviceLevel: "Premium" },
    { id: "sample-corporate", title: "Corporate, thoughtfully planned", description: "A complete planning service for launches, company celebrations and memorable brand experiences.", currency: "NGN", price: "750000", startingFrom: true, serviceLevel: "Standard" },
    { id: "sample-full-service", title: "Full-service celebration", description: "Bespoke event design, guest logistics and a dedicated production team for multi-day celebrations.", currency: "NGN", price: "3500000", startingFrom: true, serviceLevel: "Luxury" },
  ],
  rateCard: { mode: "create", currency: "NGN", document: null, lines: [], note: "" },
  consultation: { enabled: false, duration: 30, location: "video", address: "", paid: false, currency: "NGN", price: "", bankAccountId: "" },
  accounts: [], booking: { requestToBook: false, instantBook: false, deposit: 50, cancellation: "", terms: "", showAvailability: true, blockedDates: [] }, reviews: [],
};

export const specialtyColors = ["bg-[#eaf2e1] text-[#5c793c] border-[#dbe8cc]", "bg-[#e8f1fa] text-[#527a9b] border-[#d6e6f5]", "bg-[#f5eafa] text-[#8c629e] border-[#e9d8f0]", "bg-[#fff1de] text-[#a47a3c] border-[#f2e0c1]", "bg-[#fceaea] text-[#ad7272] border-[#f2d8d8]"];
export function specialtyTone(value: string) { return specialtyColors[[...value].reduce((sum, letter) => sum + letter.charCodeAt(0), 0) % specialtyColors.length]; }
export function normalizeInstagram(value: string) { return value.trim().replace(/^https?:\/\/(www\.)?instagram\.com\//i, "").replace(/^@/, "").replace(/\/$/, ""); }
