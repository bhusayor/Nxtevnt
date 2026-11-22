import type { SavedVendor } from "./planner-business-workspace";
export type PublicVendorSummary = Pick<SavedVendor, "id" | "name" | "categories" | "city" | "currency" | "price">;
/** Explicit allowlist: private contacts, reviews, preferences and event finances never enter a share URL. */
export function publicVendorSummary(vendor: SavedVendor): PublicVendorSummary {
  return { id: vendor.id, name: vendor.name, categories: vendor.categories.slice(0, 20), city: vendor.city, currency: vendor.currency, ...(vendor.price !== undefined ? { price: vendor.price } : {}) };
}
export function vendorShareUrl(vendor: SavedVendor, origin: string) {
  const bytes = new TextEncoder().encode(JSON.stringify(publicVendorSummary(vendor)));
  const encoded = btoa(Array.from(bytes, value => String.fromCharCode(value)).join("")).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  return `${origin}/vendors/${encodeURIComponent(vendor.id)}#profile=${encoded}`;
}
export function readSharedVendor(id: string, hash: string): PublicVendorSummary | null {
  try {
    const encoded = new URLSearchParams(hash.replace(/^#/, "")).get("profile");
    if (!encoded || encoded.length > 10000 || !/^[A-Za-z0-9_-]+$/.test(encoded)) return null;
    const binary = atob(encoded.replace(/-/g, "+").replace(/_/g, "/")), decoded: unknown = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(Uint8Array.from(binary, char => char.charCodeAt(0))));
    if (!decoded || typeof decoded !== "object") return null;
    const value = decoded as Record<string, unknown>;
    if (value.id !== id || typeof value.name !== "string" || !value.name.trim() || value.name.length > 100 || typeof value.city !== "string" || value.city.length > 150 || !["NGN", "USD", "GBP", "EUR"].includes(String(value.currency)) || !Array.isArray(value.categories) || value.categories.length > 20 || !value.categories.every(category => typeof category === "string" && category.length <= 100) || (value.price !== undefined && (typeof value.price !== "number" || !Number.isFinite(value.price) || value.price < 0))) return null;
    return publicVendorSummary(value as SavedVendor);
  } catch { return null; }
}
export function vendorShareChannels(url: string, name: string) {
  const text = `Take a look at ${name} on NXTEVNT`;
  return { whatsapp: `https://wa.me/?text=${encodeURIComponent(`${text}\n${url}`)}`, email: `mailto:?subject=${encodeURIComponent(`${name} · Vendor profile`)}&body=${encodeURIComponent(`${text}\n\n${url}`)}`, facebook: `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`, x: `https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}&url=${encodeURIComponent(url)}` };
}
