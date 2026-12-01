import Link from "next/link";
import type { ReactNode } from "react";
import { BrandMark } from "@/components/nextevnt/brand-logo";
import { LandingNavigation, type PublicPage } from "./landing-navigation";
import landing from "./landing.module.css";
import styles from "./public-pages.module.css";

export function PublicPageShell({ currentPage, children }: { currentPage: PublicPage; children: ReactNode }) {
  return <div className={landing.page}>
    <a href="#main" className={landing.skip}>Skip to content</a>
    <LandingNavigation currentPage={currentPage} brand={<Link href="/" aria-label="NXTEVNT home" className={landing.wordmark}><BrandMark />NXTEVNT</Link>} />
    <main id="main" className={styles.main}>{children}</main>
    <footer className={styles.footer}><Link href="/" className={landing.wordmark}><BrandMark />NXTEVNT</Link><p>Good plans. Great gatherings.</p><nav aria-label="Footer navigation"><Link href="/directory">Directory</Link><Link href="/cost-guide">Cost guide</Link><Link href="/#questions">FAQs</Link><Link href="/signup">Start planning</Link></nav></footer>
  </div>;
}
