"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { Search, MapPin } from "@/components/ui/icons";
import { directoryPreview } from "@/lib/planner-vendors";
import { vendorPresentation } from "@/lib/vendor-presentation";
import { vendorShareUrl } from "@/lib/vendor-sharing";
import { usePlannerProfile } from "@/lib/planner-business";
import { PublicPageShell } from "./public-page-shell";
import landing from "./landing.module.css";
import styles from "./public-pages.module.css";

export function DirectoryPage() {
  const [query, setQuery] = useState("");
  const [type, setType] = useState("all");
  const [city, setCity] = useState("");
  const [service, setService] = useState("");
  const planner = usePlannerProfile();
  const providers = [
    { id: `planner:${planner.slug}`, type: "planners", name: planner.brand, services: planner.specialties, city: planner.location, cover: planner.banner || "/images/landing/audiences/planner.webp", logo: planner.logo, description: "From the first conversation to the final detail.", href: `/planners/${encodeURIComponent(planner.slug)}` },
    ...directoryPreview.map(vendor => ({ id: vendor.id, type: "vendors", name: vendor.name, services: vendor.categories, city: vendor.city, cover: vendorPresentation(vendor).cover, logo: vendorPresentation(vendor).logo, description: vendorPresentation(vendor).description, href: vendorShareUrl(vendor, "") })),
  ];
  const cities = [...new Set(providers.map(provider => provider.city).filter(Boolean))].sort();
  const services = [...new Set(providers.flatMap(provider => provider.services))].sort();
  const matches = providers.filter(provider => (type === "all" || type === provider.type) && (!city || city === provider.city) && (!service || provider.services.includes(service)) && `${provider.name} ${provider.city} ${provider.services.join(" ")}`.toLowerCase().includes(query.trim().toLowerCase()));
  const filtered = query || city || service || type !== "all";
  const clear = () => { setQuery(""); setType("all"); setCity(""); setService(""); };
  return <PublicPageShell currentPage="directory">
    <section className={styles.directoryHero}>
      <div><p className={styles.eyebrow}>THE NXTEVNT DIRECTORY</p><h1>Find your people.<br /><span>Make your event.</span></h1><p>Planners to bring it together. Vendors to make it happen.</p><a href="#directory-results" className={landing.button}>Explore the directory</a></div>
      <div className={styles.heroPhotos} aria-hidden="true"><Image src="/images/landing/audiences/planner.webp" alt="" width={480} height={420} priority /><Image src="/images/vendors/cocktail-bar.jpg" alt="" width={260} height={300} priority /><span>THE TEAM BEHIND THE DAY</span></div>
    </section>
    <section id="directory-results" className={styles.directorySection} aria-labelledby="directory-title">
      <div className={styles.sectionTop}><div><p className={styles.eyebrow}>START WITH THE RIGHT PEOPLE</p><h2 id="directory-title">Who are you looking for?</h2></div><span className={styles.previewNote}>Profile previews</span></div>
      <div className={styles.searchBar}><label className={styles.search}><Search aria-hidden="true" /><span className={landing.srOnly}>Search planners and vendors</span><input value={query} onChange={event => setQuery(event.target.value)} placeholder="Name, service or city" /></label><label>Location<select value={city} onChange={event => setCity(event.target.value)}><option value="">All locations</option>{cities.map(value => <option key={value}>{value}</option>)}</select></label><label>Service<select value={service} onChange={event => setService(event.target.value)}><option value="">All services</option>{services.map(value => <option key={value}>{value}</option>)}</select></label></div>
      <div className={styles.resultsBar}><div className={styles.typeTabs} aria-label="Directory listing type">{[["all", "Everyone"], ["planners", "Planners"], ["vendors", "Vendors"]].map(([value,label]) => <button type="button" key={value} aria-pressed={type === value} onClick={() => setType(value)}>{label}</button>)}</div><p aria-live="polite">{matches.length} {matches.length === 1 ? "profile" : "profiles"}{filtered && <button type="button" onClick={clear}>Clear filters</button>}</p></div>
      <div className={styles.providerGrid}>{matches.map(provider => <article className={styles.provider} key={provider.id}>
        <div className={styles.providerCover}><Image src={provider.cover} alt={`${provider.name} portfolio`} fill sizes="(max-width: 700px) 90vw, (max-width: 1050px) 45vw, 350px" /><span>{provider.type === "planners" ? "Planner" : "Vendor"}</span></div>
        <div className={styles.providerBody}><div className={styles.providerLogo}>{provider.logo ? <Image src={provider.logo} alt="" width={58} height={58} /> : <span>{provider.name.split(" ").slice(0,2).map(word => word[0]).join("")}</span>}</div><h3>{provider.name}</h3><p>{provider.description}</p><div className={styles.serviceChips}>{provider.services.map(value => <span key={value}>{value}</span>)}</div><div className={styles.providerBottom}><span><MapPin aria-hidden="true" />{provider.city || "Location not listed"}</span><Link href={provider.href}>View profile <span aria-hidden="true">↗</span></Link></div></div>
      </article>)}</div>
      {!matches.length && <div className={styles.empty}><h3>No matches yet.</h3><p>Try another service or location.</p><button type="button" onClick={clear} className={landing.quietButton}>Clear filters</button></div>}
    </section>
    <section className={styles.bottomCta}><div><p className={styles.eyebrow}>MAKE YOUR WORK EASY TO FIND</p><h2>There’s a place for you here.</h2><p>Create your planner or vendor profile on NXTEVNT.</p></div><Link href="/signup" className={landing.button}>Create your profile</Link></section>
  </PublicPageShell>;
}
