"use client";

import { useState } from "react";
import { Search } from "@/components/ui/icons";
import { PostCard } from "./blog-card";
import { blogPosts } from "./blog-posts";
import styles from "./blog.module.css";

const categories = Array.from(new Set(blogPosts.map(post => post.category)));

export function BlogLibrary() {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("");
  const terms = query.toLowerCase().trim().split(/\s+/).filter(Boolean);
  const filtered = Boolean(category || terms.length);
  const results = blogPosts.filter(post => {
    const text = `${post.title} ${post.description} ${post.category} ${post.sections.map(section => section.heading).join(" ")}`.toLowerCase();
    return (!category || post.category === category) && terms.every(term => text.includes(term));
  });

  return <section aria-label="Browse guides">
    <div className={styles.blogTools}>
      <div className={styles.blogTopics} role="group" aria-label="Guide topics">
        <button type="button" aria-pressed={!category} onClick={() => setCategory("")}>All guides</button>
        {categories.map(topic => <button key={topic} type="button" aria-pressed={category === topic} onClick={() => setCategory(topic)}>{topic}</button>)}
      </div>
      <label className={styles.blogSearch}>
        <Search size={17} aria-hidden="true" />
        <input type="search" value={query} placeholder="Search guides" aria-label="Search guides" onChange={event => setQuery(event.target.value)} />
      </label>
    </div>
    <p className="sr-only" role="status">{results.length} {results.length === 1 ? "guide" : "guides"}</p>
    {results.length ? <div className={styles.indexGrid}>
      {results.map((post, index) => <PostCard key={post.slug} post={post} heading="h2" featured={!filtered && index === 0} />)}
    </div> : <div className={styles.blogEmpty}>
      <h2>No guides found</h2>
      <p>Try another search or browse all topics.</p>
      <button type="button" onClick={() => { setQuery(""); setCategory(""); }}>Clear filters</button>
    </div>}
  </section>;
}
