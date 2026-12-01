"use client";
import { useSyncExternalStore } from "react";
import Image from "next/image";
import { MapPin, Star } from "@/components/ui/icons";
import { publicDirectoryVendors } from "@/lib/public-directory";
import { readSharedVendor } from "@/lib/vendor-sharing";
import { vendorPresentation } from "@/lib/vendor-presentation";
import { vendorProfileGallery } from "@/lib/vendor-profile";
import { formatBudgetMoney } from "@/lib/planner-budget";
import { VendorGallery } from "./vendor-gallery";
const subscribe = (callback: () => void) => { window.addEventListener("hashchange", callback); return () => window.removeEventListener("hashchange", callback); };
export function SharedVendorProfile({ id }: { id: string }) {
  const hash = useSyncExternalStore(subscribe, () => window.location.hash, () => "");
  const sharedVendor = readSharedVendor(id, hash);
  const directoryVendor = publicDirectoryVendors.find(vendor => vendor.id === id);
  const vendor = sharedVendor ?? directoryVendor;
  if (!vendor) return <main className="flex min-h-dvh items-center justify-center bg-[#f6f8f3] p-6"><div className="max-w-md rounded-2xl border border-border-subtle bg-white p-8 text-center"><h1 className="text-xl font-semibold">Vendor profile unavailable</h1><p className="mt-3 text-sm leading-6 text-text-secondary">Ask your planner for the complete profile link.</p></div></main>;
  const display = { ...vendor, phone: "", email: "", instagram: "", preferred: false };
  const look = vendorPresentation(display);
  const gallery = vendorProfileGallery(display);
  const rating = sharedVendor ? undefined : directoryVendor?.rating;
  return <main className="min-h-dvh bg-[#f3f6ef] px-4 py-6 sm:py-10">
    <div className="mx-auto max-w-3xl">
      <p className="mb-4 text-xs font-semibold tracking-wide text-brand-primary">NXTEVNT · {sharedVendor ? "Vendor recommendation" : "Directory preview"}</p>
      <article className="overflow-hidden rounded-3xl border border-[#dce4d5] bg-white">
        <div className="relative h-52 sm:h-64">
          <Image src={look.cover} alt={`${vendor.categories[0] || "Event"} inspiration`} fill sizes="800px" className="object-cover" />
        </div>
        <div className="relative p-6 pt-12 sm:p-8 sm:pt-12">
          {look.logo && <Image src={look.logo} alt={`${vendor.name} logo`} width={80} height={80} className="absolute -top-10 left-6 rounded-2xl border-[5px] border-white bg-white shadow-sm sm:left-8" />}
          <h1 className="text-2xl font-semibold tracking-tight text-[#26432f]">{vendor.name}</h1>
          <p className="mt-2 text-sm leading-6 text-text-secondary">{look.description}</p>
          <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-text-tertiary">
            <span className="inline-flex items-center gap-1.5"><MapPin className="size-3.5" aria-hidden="true" />{vendor.city || "Location on request"}</span>
            {rating !== undefined && <span className="inline-flex items-center gap-1.5"><Star weight="fill" className="size-3.5 text-[#9b692b]" aria-hidden="true" />{`${rating.toFixed(1)} / 5 · Demo rating`}</span>}
          </div>
          <div className="mt-4 flex flex-wrap gap-2">{vendor.categories.map(category => <span key={category} className="rounded-lg bg-[#f0f5ea] px-3 py-1.5 text-xs text-brand-primary">{category}</span>)}</div>
          <section className="mt-6 rounded-2xl bg-[#f5f8f0] p-5">
            <p className="text-[10px] text-text-tertiary">Starting from</p>
            <p className="mt-1 text-xl font-semibold">{vendor.price !== undefined ? formatBudgetMoney(vendor.price, vendor.currency) : "Request a quote"}</p>
            <p className="mt-2 text-xs leading-5 text-text-secondary">Discuss availability, your event requirements and final pricing with your planner.</p>
          </section>
          {gallery.length > 0 && <div className="mt-7"><VendorGallery images={gallery} /></div>}
        </div>
      </article>
      {sharedVendor && <p className="mt-4 text-center text-[11px] text-text-tertiary">Profile details as shared by your planner.</p>}
    </div>
  </main>;
}
