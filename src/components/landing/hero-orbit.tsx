import Image from "next/image";
import styles from "./landing.module.css";

const photographs = [
  "/images/auth/nigerian-traditional-wedding.jpg",
  "/images/auth/gala-dinner.jpg",
  "/images/vendors/cocktail-bar.jpg",
  "/images/auth/nigerian-wedding-party.jpg",
  "/images/auth/lagos-conference.jpg",
  "/images/vendors/wedding-cake.jpg",
  "/images/auth/wedding-reception.jpg",
  "/images/vendors/catering.jpg",
  "/images/auth/live-concert.jpg",
  "/images/auth/nigerian-traditional-wedding.jpg",
];

/** Separate layers let pointer depth, idle drift and scroll movement compose cleanly. */
export function HeroOrbit() {
  return <div className={styles.heroOrbit} aria-hidden="true" data-hero-orbit>
    {photographs.map((src, index) => <div className={styles.orbitPosition} data-orbit-position key={`${src}-${index}`}>
      <div className={styles.orbitDepth} data-orbit-depth><div className={styles.orbitPhoto} data-orbit-photo>
        <Image src={src} alt="" fill sizes="(max-width: 760px) 110px, 200px" priority={index < 4} />
      </div></div>
    </div>)}
  </div>;
}
