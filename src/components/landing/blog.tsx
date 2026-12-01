import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, ArrowUpRight } from "@/components/ui/icons";
import { PostCard, ReadingTime } from "./blog-card";
import { BlogLibrary } from "./blog-library";
import { blogPosts, type BlogPost } from "./blog-posts";
import { PublicPageShell } from "./public-page-shell";
import styles from "./blog.module.css";

export function HomepageBlog() {
  return <section id="blog" className={styles.home} aria-labelledby="home-blog-title">
    <div className={styles.container}>
      <header className={styles.homeHeader} data-reveal>
        <div>
          <p className={styles.category}>Blog</p>
          <h2 id="home-blog-title">Event planning guides</h2>
        </div>
        <Link href="/blog" className={styles.inlineLink}>View all articles <ArrowUpRight size={17} aria-hidden="true" /></Link>
      </header>
      <div className={styles.previewGrid} data-reveal>
        {blogPosts.slice(0, 3).map(post => <PostCard key={post.slug} post={post} />)}
      </div>
    </div>
  </section>;
}

export function BlogIndex() {
  return <PublicPageShell currentPage="blog">
    <section className={`${styles.container} ${styles.blogIndex}`} aria-labelledby="blog-title">
      <header className={styles.indexHeader}>
        <p className={styles.category}>NXTEVNT Blog</p>
        <h1 id="blog-title">Event planning guides</h1>
        <p>From the first budget to the last guest through the door.</p>
      </header>
      <BlogLibrary />
    </section>
  </PublicPageShell>;
}

export function BlogArticle({ post }: { post: BlogPost }) {
  return <PublicPageShell currentPage="blog">
    <article className={`${styles.container} ${styles.article}`}>
      <header className={styles.articleHeader}>
        <Link href="/blog" className={styles.inlineLink}><ArrowLeft size={16} aria-hidden="true" /> All articles</Link>
        <div className={styles.articleMeta}>
          <p className={styles.category}>{post.category}</p>
          <ReadingTime post={post} />
        </div>
        <h1>{post.title}</h1>
        <p className={styles.description}>{post.description}</p>
      </header>
      <div className={styles.articlePhoto}>
        <Image src={post.image.src} alt={post.image.alt} fill sizes="(max-width: 760px) 92vw, 1080px" />
      </div>
      <div className={styles.articleBody}>
        {post.sections.map(section => <section key={section.heading}>
          <h2>{section.heading}</h2>
          {section.paragraphs.map(paragraph => <p key={paragraph}>{paragraph}</p>)}
        </section>)}
        <Link href={post.resource.href} className={styles.resourceLink}>{post.resource.label} <ArrowUpRight size={17} aria-hidden="true" /></Link>
        <nav className={styles.related} aria-label="More articles">
          <h2>More articles</h2>
          {blogPosts.filter(related => related.slug !== post.slug).slice(0, 2).map(related => <Link key={related.slug} href={`/blog/${related.slug}`} className={styles.inlineLink}>
            {related.title} <ArrowUpRight size={16} aria-hidden="true" />
          </Link>)}
        </nav>
      </div>
    </article>
  </PublicPageShell>;
}
