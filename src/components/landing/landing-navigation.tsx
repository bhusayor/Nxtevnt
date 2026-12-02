"use client";

import Link from "next/link";
import Image from "next/image";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { ArrowUpRight, ChevronDown, Menu, X } from "@/components/ui/icons";
import { PublicThemeMenu } from "./public-theme-menu";
import styles from "./landing.module.css";

const roles = [
  { id: "planners", name: "Planner", detail: "Lead the plan, from enquiry to event day.", image: "/images/landing/audiences/planner.webp", alt: "Event coordinators preparing the guest registration desk" },
  { id: "clients", name: "Client", detail: "See the ideas. Make the decisions.", image: "/images/auth/nigerian-traditional-wedding.jpg", alt: "A couple celebrating their traditional wedding" },
  { id: "vendors", name: "Vendor", detail: "Show your work and connect with planners.", image: "/images/vendors/cocktail-bar.jpg", alt: "A bartender preparing drinks for an event" },
  { id: "guests", name: "Guest", detail: "Open your invite and get ready for the day.", image: "/images/auth/nigerian-wedding-party.jpg", alt: "Guests dancing together at a wedding celebration" },
];

const publicLinks = [
  { page: "directory", href: "/directory", label: "Directory" },
  { page: "cost-guide", href: "/cost-guide", label: "Cost guide" },
  { page: "pricing", href: "/pricing", label: "Pricing" },
  { page: "blog", href: "/blog", label: "Blog" },
] as const;

export type PublicPage = (typeof publicLinks)[number]["page"] | "information";

export function LandingNavigation({ brand, currentPage = "home" }: { brand: ReactNode; currentPage?: PublicPage | "home" }) {
  const root = useRef<HTMLElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const mobileTrigger = useRef<HTMLButtonElement>(null);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const openedByHover = useRef(false);
  const [open, setOpen] = useState(false);
  const [mobile, setMobile] = useState(false);
  const [active, setActive] = useState(0);
  const roleHref = (id: string) => `${currentPage === "home" ? "" : "/"}#${id}`;
  const role = roles[active];

  useEffect(() => {
    if (!open && !mobile) return;
    const outside = (event: PointerEvent) => {
      if (!root.current?.contains(event.target as Node)) { setOpen(false); setMobile(false); }
    };
    const escape = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      event.preventDefault();
      if (closeTimer.current) clearTimeout(closeTimer.current);
      if (root.current?.contains(document.activeElement)) (mobile ? mobileTrigger.current : trigger.current)?.focus();
      setOpen(false); setMobile(false);
    };
    document.addEventListener("pointerdown", outside);
    document.addEventListener("keydown", escape);
    return () => { document.removeEventListener("pointerdown", outside); document.removeEventListener("keydown", escape); };
  }, [open, mobile]);
  useEffect(() => () => { if (closeTimer.current) clearTimeout(closeTimer.current); }, []);

  function cancelClose() { if (closeTimer.current) { clearTimeout(closeTimer.current); closeTimer.current = null; } }
  function close() {
    cancelClose();
    openedByHover.current = false;
    setOpen(false);
    setMobile(false);
  }
  function roleLinks(compact = false) {
    return <div className={styles.audienceLinks}>
      {roles.map((item, index) => <a href={roleHref(item.id)} key={item.id} data-active={!compact && active === index} onPointerEnter={() => setActive(index)} onFocus={() => setActive(index)} onClick={close}>
        <span className={styles.audienceThumbnail}><Image src={item.image} alt="" fill sizes="64px" /></span>
        <span><strong>{item.name}</strong><span>{item.detail}</span></span>
        <span className={styles.audienceArrow} aria-hidden="true"><ArrowUpRight weight="bold" /></span>
      </a>)}
    </div>;
  }
  function pageLinks(compact = false) {
    return publicLinks.map(({ page, href, label }) => <Link
      key={page}
      href={href}
      aria-current={currentPage === page ? "page" : undefined}
      onPointerEnter={compact ? undefined : () => setOpen(false)}
      onClick={close}
    >{label}</Link>);
  }

  return <><header ref={root} className={currentPage === "home" ? `${styles.header} ${styles.filmHeader}` : styles.header} data-audience-open={open && !mobile} onPointerEnter={cancelClose} onPointerLeave={event => { if (event.pointerType === "mouse" && open) closeTimer.current = setTimeout(() => setOpen(false), 160); }} onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) close(); }} onKeyDown={event => {
    if (event.key === "Escape" && (open || mobile)) { event.preventDefault(); event.stopPropagation(); const focus = mobile ? mobileTrigger.current : trigger.current; close(); focus?.focus(); }
  }}>
    <div className={styles.headerInner}>
      {brand}
      <nav className={styles.desktopNav} aria-label="Main navigation">
        <button ref={trigger} type="button" className={styles.audienceTrigger} aria-expanded={open} aria-controls="audience-navigation" onClick={() => {
          cancelClose();
          setOpen(openedByHover.current || !open);
          openedByHover.current = false;
        }} onPointerEnter={event => {
          if (event.pointerType !== "mouse") return;
          cancelClose();
          setMobile(false);
          if (!open) openedByHover.current = true;
          setOpen(true);
        }} onKeyDown={event => {
          if (event.key === "ArrowDown") { event.preventDefault(); setOpen(true); requestAnimationFrame(() => root.current?.querySelector<HTMLAnchorElement>("#audience-navigation a")?.focus()); }
        }}>Who is it for <ChevronDown aria-hidden="true" /></button>
        {pageLinks()}
      </nav>
      <div className={styles.headerActions}>
        <PublicThemeMenu onOpen={close} />
        <div className={styles.account}><Link href="/login">Log in</Link><Link href="/signup" className={styles.button}>Sign up</Link></div>
        <button ref={mobileTrigger} type="button" aria-label={mobile ? "Close navigation" : "Open navigation"} aria-expanded={mobile} aria-controls="mobile-navigation" className={styles.menuButton} onClick={() => { setMobile(!mobile); setOpen(false); }}>{mobile ? <X /> : <Menu />}</button>
      </div>
    </div>
    {open && !mobile && <div className={styles.audiencePanel} id="audience-navigation">
      {roleLinks()}
      <figure className={styles.audiencePreview}>
        <div className={styles.audiencePreviewImage} data-role={role.id}>
          <Image key={role.id} src={role.image} alt={role.alt} fill sizes="(max-width: 1100px) 45vw, 560px" />
        </div>
        <figcaption>For the {role.name.toLowerCase()}</figcaption>
      </figure>
    </div>}
    {mobile && <nav id="mobile-navigation" className={styles.mobileNav} aria-label="Mobile navigation">
      <button type="button" className={styles.audienceTrigger} aria-expanded={open} aria-controls="mobile-audiences" onClick={() => setOpen(!open)}>Who is it for <ChevronDown aria-hidden="true" /></button>
      {open && <div id="mobile-audiences">{roleLinks(true)}</div>}
      {pageLinks(true)}
      <div className={styles.mobileAccount}><Link href="/login" onClick={close}>Log in</Link><Link href="/signup" className={styles.button} onClick={close}>Sign up</Link></div>
    </nav>}
  </header></>;
}
