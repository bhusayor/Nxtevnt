"use client";
import { Input } from "@/components/ui/input";


import Image from "next/image";
import Link from "next/link";
import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { ArrowUpRight, ChevronDown, MapPin, Search, Star, X } from "@/components/ui/icons";
import { Select } from "@/components/ui/select";
import { plannerServiceLevels, profileEventType, type PlannerServiceLevel } from "@/lib/planner-profile-types";
import { currencies, formatBudgetMoney } from "@/lib/planner-budget";
import { plannerPackageStartingPrice, useDirectoryProviders } from "./directory-providers";
import { ProMark } from "@/components/planner/profile/pro-mark";
import { PublicPageShell } from "./public-page-shell";
import landing from "./landing.module.css";
import styles from "./public-pages.module.css";

const listingTypes = [
  { value: "all", label: "Everyone" },
  { value: "planners", label: "Planners" },
  { value: "vendors", label: "Vendors" },
] as const;
type ListingType = typeof listingTypes[number]["value"];

const any = "any";
const ratingOptions = [
  { value: any, label: "Any rating" },
  { value: "4", label: "4.0 stars and up" },
  { value: "4.5", label: "4.5 stars and up" },
  { value: "4.8", label: "4.8 stars and up" },
];
const priceBands = [
  { value: any, label: "Any price" },
  { value: "low", label: "₦ · Under ₦250,000" },
  { value: "mid", label: "₦₦ · ₦250,000 to ₦749,999" },
  { value: "high", label: "₦₦₦ · ₦750,000 and up" },
];
const tiers = [
  { value: any, label: "Any tier" },
  { value: "standard", label: "Standard" },
  { value: "premium", label: "Premium" },
  { value: "elite", label: "Elite" },
];
const tierNames = { standard: "Standard", premium: "Premium", elite: "Elite" };
const serviceLevels = [{ value: any, label: "Any service level" }, ...plannerServiceLevels.map(level => ({ value: level, label: level }))];
const emptyFilters = {
  categories: [] as string[],
  cities: [] as string[],
  plannerRating: any,
  clientRating: any,
  price: any,
  priceCurrency: "NGN",
  tier: any,
  serviceLevel: any,
  date: "",
};
const dateLabel = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
const naira = new Intl.NumberFormat("en-NG", { style: "currency", currency: "NGN", maximumFractionDigits: 0 });

function priceThresholds(currency: string) {
  return currency === "NGN" ? [250_000, 750_000] : [500, 1500];
}

function matchesPrice(min: number, max: number, band: string, currency: string) {
  const [middle, high] = priceThresholds(currency);
  if (band === "low") return min < middle;
  if (band === "mid") return max >= middle && min < high;
  return max >= high;
}

function DirectoryFilterMenu({ label, active, count, align, children }: {
  label: string;
  active?: boolean;
  count?: number;
  align?: "end";
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const id = useId();
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const closeOnOutsideClick = (event: PointerEvent) => {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", closeOnOutsideClick);
    return () => document.removeEventListener("pointerdown", closeOnOutsideClick);
  }, [open]);

  return <div
    ref={root}
    className={styles.filterMenu}
    data-align={align}
    onBlur={event => {
      if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) setOpen(false);
    }}
    onKeyDown={event => {
      if (!open || event.key !== "Escape" || event.defaultPrevented) return;
      event.preventDefault();
      setOpen(false);
      trigger.current?.focus();
    }}
  >
    <button
      ref={trigger}
      type="button"
      className={styles.filterPill}
      data-active={active || Boolean(count)}
      aria-controls={id}
      aria-expanded={open}
      onClick={() => setOpen(current => !current)}
    >
      <span>{label}</span>
      {count ? <span className={styles.filterCount}>{count}</span> : null}
      {active && !count && <span className={styles.filterDot} aria-hidden="true" />}
      <ChevronDown aria-hidden="true" />
    </button>
    <div id={id} className={styles.filterMenuContent} aria-label={`${label} options`} hidden={!open}>
      {open && children}
    </div>
  </div>;
}

function DirectoryChoices({ label, options, selected, onChange }: {
  label: string;
  options: string[];
  selected: string[];
  onChange: (value: string[]) => void;
}) {
  const [search, setSearch] = useState("");
  const visible = options.filter(option => option.toLowerCase().includes(search.trim().toLowerCase()));

  return <fieldset className={styles.filterChoices}>
    <legend>{label}</legend>
    {options.length > 5 && <input className={styles.filterInput} type="search" aria-label={`Search ${label.toLowerCase()}`} placeholder={`Search ${label.toLowerCase()}`} value={search} onChange={event => setSearch(event.target.value)} />}
    <div className={styles.choiceOptions}>
      {visible.map(option => <label key={option}>
        <input
          type="checkbox"
          checked={selected.includes(option)}
          onChange={event => onChange(event.target.checked ? [...selected, option] : selected.filter(value => value !== option))}
        />
        <span>{option}</span>
      </label>)}
      {visible.length === 0 && <p>No options found.</p>}
    </div>
  </fieldset>;
}

export function DirectoryPage({ startingType = "all", startingLevel }: { startingType?: ListingType; startingLevel?: PlannerServiceLevel } = {}) {
  const [query, setQuery] = useState("");
  const [type, setType] = useState<ListingType>(startingType);
  const [filters, setFilters] = useState({ ...emptyFilters, serviceLevel: startingLevel ?? any });
  const providers = useDirectoryProviders();
  const listings = providers.filter(provider => type === "all" || provider.type === type);
  const cities = [...new Set(listings.flatMap(provider => provider.serviceCities).filter(Boolean))].sort();
  const categories = [...new Set(listings.flatMap(provider => provider.services).filter(Boolean))].sort();
  const searchTerm = query.trim().toLowerCase();
  const eventDay = filters.date ? new Date(`${filters.date}T00:00:00Z`) : null;
  const matches = listings.flatMap(provider => {
    const level = provider.type === "planners" && filters.serviceLevel !== any ? filters.serviceLevel : undefined;
    const matchingPackages = level && provider.type === "planners" ? provider.packages.filter(item => item.serviceLevel === level) : undefined;
    if (matchingPackages?.length === 0) return [];
    const price = matchingPackages ? plannerPackageStartingPrice(matchingPackages) : provider.price;
    const typical = provider.type === "planners" ? provider.typicalFees.filter(fee => !filters.categories.length || filters.categories.some(category => profileEventType(category) === fee.type)) : [];
    const displayFee = typical.find(fee => fee.currency === filters.priceCurrency && (filters.price === any || matchesPrice(Number(fee.min), Number(fee.max), filters.price, fee.currency))) ?? (filters.price === any ? typical[0] : undefined);
    const priceMatch = filters.price === any || (provider.type === "planners" ? Boolean(displayFee) : filters.priceCurrency === "NGN" && price !== undefined && matchesPrice(price, price, filters.price, "NGN"));
    const searchText = [provider.name, provider.city, ...provider.serviceCities, ...provider.services].join(" ").toLowerCase();
    const matchesFilters = searchText.includes(searchTerm)
      && (!filters.cities.length || provider.serviceCities.some(city => filters.cities.includes(city)))
      && (!filters.categories.length || provider.services.some(service => filters.categories.includes(service)))
      && (filters.plannerRating === any || (provider.plannerRating ?? 0) >= Number(filters.plannerRating))
      && (filters.clientRating === any || (provider.clientRating ?? 0) >= Number(filters.clientRating))
      && priceMatch
      && (filters.tier === any || provider.tier === filters.tier)
      && (!eventDay || (provider.availability
        ? !provider.availability.has(filters.date)
        : provider.availableWeekdays?.includes(eventDay.getUTCDay())));
    return matchesFilters ? [{ ...provider, price, level, displayFee }] : [];
  }).sort((a, b) => Number(b.pro) - Number(a.pro));
  const updateFilter = <Key extends keyof typeof emptyFilters>(key: Key, value: typeof emptyFilters[Key]) =>
    setFilters(current => ({ ...current, [key]: value }));
  const clear = () => { setQuery(""); setFilters(emptyFilters); };
  const changeType = (value: ListingType) => {
    setType(value);
    const nextListings = providers.filter(provider => value === "all" || provider.type === value);
    setFilters(current => ({
      ...current,
      categories: current.categories.filter(category => nextListings.some(provider => provider.services.includes(category))),
      cities: current.cities.filter(city => nextListings.some(provider => provider.serviceCities.includes(city))),
      plannerRating: value === "planners" ? any : current.plannerRating,
      tier: value === "planners" ? any : current.tier,
      serviceLevel: value === "planners" ? current.serviceLevel : any,
    }));
  };
  const [middle, high] = priceThresholds(filters.priceCurrency);
  const money = (amount: number) => formatBudgetMoney(amount, filters.priceCurrency);
  const displayedBands = filters.priceCurrency === "NGN" ? priceBands : [
    { value: any, label: "Any price" },
    { value: "low", label: `Under ${money(middle)}` },
    { value: "mid", label: `${money(middle)} to under ${money(high)}` },
    { value: "high", label: `${money(high)} and up` },
  ];
  const selectOptions = [
    ...(type === "planners" ? [] : [{ key: "plannerRating" as const, label: "Planner rating", options: ratingOptions }]),
    { key: "clientRating" as const, label: "Client rating", options: ratingOptions },
    { key: "price" as const, label: "Price band", options: displayedBands },
    ...(type === "planners"
      ? [{ key: "serviceLevel" as const, label: "Service level", options: serviceLevels }]
      : [{ key: "tier" as const, label: "Tier", options: tiers }]),
  ];
  const activeFilters = [
    ...filters.categories.map(value => ({ key: `category:${value}`, label: value, clear: () => updateFilter("categories", filters.categories.filter(item => item !== value)) })),
    ...filters.cities.map(value => ({ key: `city:${value}`, label: value, clear: () => updateFilter("cities", filters.cities.filter(item => item !== value)) })),
    ...selectOptions.flatMap(({ key, label, options }) => filters[key] === any ? [] : [{
      key,
      label: `${label}: ${options.find(option => option.value === filters[key])?.label ?? filters[key]}`,
      clear: () => updateFilter(key, any),
    }]),
    ...(eventDay ? [{ key: "date", label: dateLabel.format(eventDay), clear: () => updateFilter("date", "") }] : []),
  ];
  const filtered = Boolean(searchTerm || activeFilters.length);
  return <PublicPageShell currentPage="directory">
    <section className={styles.directoryHero}>
      <div><p className={styles.eyebrow}>THE NXTEVNT DIRECTORY</p><h1>Find your people.<br /><span>Make your event.</span></h1><p>Planners to bring it together. Vendors to make it happen.</p><a href="#directory-results" className={landing.button}>Explore the directory</a></div>
      <div className={styles.heroPhotos} aria-hidden="true"><Image src="/images/landing/audiences/planner.webp" alt="" width={480} height={420} priority /><Image src="/images/vendors/cocktail-bar.jpg" alt="" width={260} height={300} priority /><span>THE TEAM BEHIND THE DAY</span></div>
    </section>
    <section id="directory-results" className={styles.directorySection} aria-labelledby="directory-title">
      <h2 id="directory-title" className="sr-only">Browse planners and vendors</h2>
      <div className={styles.directoryToolbar}>
        <div className={styles.typeTabs} role="group" aria-label="Directory listing type">
          {listingTypes.map(({ value, label }) => <button type="button" key={value} aria-pressed={type === value} onClick={() => changeType(value)}>{label}</button>)}
        </div>
        <label className={styles.search}>
          <Search aria-hidden="true" />
          <span className="sr-only">Search planners and vendors</span>
          <input type="search" value={query} onChange={event => setQuery(event.target.value)} placeholder="Search by name, service or city" />
        </label>
        <div className={styles.filterRow} role="group" aria-label="Directory filters">
          <DirectoryFilterMenu label="Category" count={filters.categories.length}>
            <DirectoryChoices key={`category-${type}`} label="Categories" options={categories} selected={filters.categories} onChange={value => updateFilter("categories", value)} />
          </DirectoryFilterMenu>
          <DirectoryFilterMenu label="City" count={filters.cities.length}>
            <DirectoryChoices key={`city-${type}`} label="Cities" options={cities} selected={filters.cities} onChange={value => updateFilter("cities", value)} />
          </DirectoryFilterMenu>
          {selectOptions.map(({ key, label, options }) => <Select
            key={key}
            ariaLabel={label}
            displayValue={label}
            value={filters[key]}
            options={options}
            onValueChange={value => updateFilter(key, value)}
            className={`${styles.filterPill} ${filters[key] !== any ? styles.filterSelected : ""}`}
            contentClassName={`${styles.costSelectMenu} ${styles.directorySelectMenu}`}
          />)}
          {listings.some(provider => provider.type === "planners" && provider.typicalFees.some(fee => fee.currency !== "NGN")) && <Select ariaLabel="Price currency" displayValue={filters.priceCurrency} value={filters.priceCurrency} options={currencies.map(({ code }) => ({ label: code, value: code }))} onValueChange={value => updateFilter("priceCurrency", value)} className={styles.filterPill} contentClassName={styles.directorySelectMenu} />}
          <DirectoryFilterMenu label="Available on" active={Boolean(eventDay)} align="end">
            <label className={styles.dateFilter}>
              Event date
              <Input className={styles.filterInput} type="date" value={filters.date} onChange={event => updateFilter("date", event.target.value)} />
            </label>
            <p className={styles.dateNote}>Confirm availability with the provider.</p>
          </DirectoryFilterMenu>
        </div>
      </div>
      <div className={styles.resultsBar}>
        <span className={styles.previewNote}>Vendor listings, ratings and dates are examples.</span>
        {activeFilters.length > 0 && <div className={styles.appliedFilters} role="group" aria-label="Active filters">
          {activeFilters.map(filter => <button key={filter.key} type="button" aria-label={`Remove ${filter.label} filter`} onClick={filter.clear}>{filter.label}<X aria-hidden="true" /></button>)}
        </div>}
        <p role="status">Showing {matches.length} of {listings.length} {listings.length === 1 ? "profile" : "profiles"}</p>
        {filtered && <button type="button" className={styles.clearFilters} onClick={clear}>Clear filters</button>}
      </div>
      <div className={styles.providerGrid}>{matches.map(provider => <article className={styles.provider} key={provider.id}>
        <Link href={provider.href} className={styles.providerLink} aria-label={`View profile for ${provider.name}`} aria-describedby={`rating-${provider.id}`}>
          <div className={styles.providerCover}>
            <Image src={provider.cover} alt="" fill unoptimized={provider.cover.startsWith("data:")} sizes="(max-width: 700px) 90vw, (max-width: 1050px) 45vw, 350px" />
            <span>{provider.type === "planners" ? "Planner" : "Vendor"}{provider.level ? ` · ${provider.level}` : provider.tier ? ` · ${tierNames[provider.tier]}` : ""}</span>
          </div>
          <div className={styles.providerBody}>
            <div className={styles.providerLogo}>{provider.logo ? <Image src={provider.logo} alt="" unoptimized={provider.logo.startsWith("data:")} width={58} height={58} /> : <span>{provider.name.split(" ").slice(0,2).map(word => word[0]).join("")}</span>}</div>
            <div className="flex flex-wrap items-center gap-2"><h3>{provider.name}</h3>{provider.pro && <ProMark />}</div>
            <span id={`rating-${provider.id}`} className={styles.providerRating}>
              <Star weight={provider.rating === undefined ? "regular" : "fill"} aria-hidden="true" />
              {provider.rating === undefined ? "No reviews yet" : <span>{provider.rating.toFixed(1)}<span className="sr-only"> out of 5 stars</span></span>}
              {provider.plannerRating !== undefined && provider.clientRating !== undefined && <span>Planners · {provider.clientRating.toFixed(1)} Clients</span>}
            </span>
            <p>{provider.description}</p>
            <div className={styles.serviceChips}>{provider.services.map(value => <span key={value}>{value}</span>)}</div>
            {provider.displayFee ? <p className={styles.providerPrice}>Typical <strong>{formatBudgetMoney(Number(provider.displayFee.min), provider.displayFee.currency)} – {formatBudgetMoney(Number(provider.displayFee.max), provider.displayFee.currency)}</strong></p> : provider.price !== undefined && <p className={styles.providerPrice}>From <strong>{naira.format(provider.price)}</strong></p>}
            <div className={styles.providerBottom}>
              <span><MapPin aria-hidden="true" />{provider.city || "Location not listed"}</span>
              <span className={styles.providerAction}>View profile <ArrowUpRight aria-hidden="true" /></span>
            </div>
          </div>
        </Link>
      </article>)}</div>
      {!matches.length && <div className={styles.empty}><h3>No matches yet.</h3><p>Try a different search or clear a filter to see more profiles.</p><button type="button" onClick={clear} className={landing.quietButton}>Clear filters</button></div>}
    </section>
    <section className={styles.bottomCta}><div><p className={styles.eyebrow}>MAKE YOUR WORK EASY TO FIND</p><h2>There’s a place for you here.</h2><p>Create your planner or vendor profile on NXTEVNT.</p></div><Link href="/signup" className={landing.button}>Create your profile</Link></section>
  </PublicPageShell>;
}
