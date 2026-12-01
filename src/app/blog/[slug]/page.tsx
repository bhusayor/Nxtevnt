import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BlogArticle } from "@/components/landing/blog";
import { blogPosts } from "@/components/landing/blog-posts";

type PageProps = { params: Promise<{ slug: string }> };

export function generateStaticParams() {
  return blogPosts.map(({ slug }) => ({ slug }));
}

async function getPost({ params }: PageProps) {
  const { slug } = await params;
  const post = blogPosts.find(post => post.slug === slug);
  if (!post) notFound();
  return post;
}

export async function generateMetadata(props: PageProps): Promise<Metadata> {
  const post = await getPost(props);
  return { title: { absolute: `${post.title} | NXTEVNT Blog` }, description: post.description };
}

export default async function Page(props: PageProps) {
  const post = await getPost(props);
  return <BlogArticle post={post} />;
}
