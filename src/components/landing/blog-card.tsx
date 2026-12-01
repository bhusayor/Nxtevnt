import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, Clock3 } from "@/components/ui/icons";
import type { BlogPost } from "./blog-posts";
import styles from "./blog.module.css";

export function ReadingTime({ post, id }: { post: BlogPost; id?: string }) {
  const articleText = [
    post.title,
    post.description,
    ...post.sections.flatMap(section => [section.heading, ...section.paragraphs]),
  ].join(" ");
  const minutes = Math.ceil(articleText.trim().split(/\s+/).length / 200);

  return <span id={id} className={styles.readingTime}><Clock3 size={15} aria-hidden="true" />{minutes} min read</span>;
}

export function PostCard({ post, heading: Heading = "h3", featured = false }: { post: BlogPost; heading?: "h2" | "h3"; featured?: boolean }) {
  const readingTimeId = `reading-time-${post.slug}`;
  return <article className={styles.postCard} data-featured={featured}>
    <Link href={`/blog/${post.slug}`} className={styles.postLink} aria-labelledby={`post-${post.slug}`} aria-describedby={readingTimeId}>
      <div className={styles.postPhoto}>
        <Image src={post.image.src} alt={post.image.alt} fill sizes={`(max-width: 760px) 90vw, ${featured ? "580px" : "360px"}`} />
      </div>
      <div className={styles.postCopy}>
        <p className={styles.category}>{post.category}</p>
        <Heading id={`post-${post.slug}`}>{post.title}</Heading>
        <p className={styles.description}>{post.description}</p>
        <div className={styles.postFooter}>
          <span className={styles.readAction}>Read article <ArrowUpRight size={15} aria-hidden="true" /></span>
          <ReadingTime id={readingTimeId} post={post} />
        </div>
      </div>
    </Link>
  </article>;
}
