import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import { BookMarked, Clock } from "lucide-react";
import { getDictionary } from "@/i18n";
import { getSiteUrl } from "@/lib/env";
import { formatDate } from "@/lib/utils";
import { sanitizePostHtml } from "@/lib/security/sanitize";
import {
  getPublishedPostBySlug,
  getRelatedPosts,
} from "@/lib/posts/public-queries";
import { PostCard } from "@/components/posts/post-card";
import { PostEngagement } from "@/components/posts/post-engagement";
import { ShareButtons } from "@/components/posts/share-buttons";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  "use cache";
  const { slug } = await params;
  const post = await getPublishedPostBySlug(slug);
  if (!post) return {};

  const dict = getDictionary("om");
  const siteUrl = getSiteUrl();
  const canonicalUrl = `${siteUrl}/posts/${post.slug}`;
  const authorName = post.author.full_name || post.author.username;

  return {
    title: post.title,
    description: post.excerpt || dict.brand.description,
    alternates: {
      canonical: canonicalUrl,
    },
    openGraph: {
      type: "article",
      url: canonicalUrl,
      title: post.title,
      description: post.excerpt || dict.brand.description,
      publishedTime: post.published_at ?? post.created_at,
      modifiedTime: post.updated_at,
      authors: [authorName],
      tags: post.tags,
    },
    twitter: {
      card: "summary_large_image",
      title: post.title,
      description: post.excerpt || dict.brand.description,
    },
  };
}

async function PostDetail({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const post = await getPublishedPostBySlug(slug);

  if (!post) {
    notFound();
  }

  const dict = getDictionary("om");
  const related = await getRelatedPosts(post.category_slug, post.id);
  const categoryName = dict.categories[post.category_slug]?.name ?? post.category_slug;
  const authorName = post.author.full_name || post.author.username;
  const initials = authorName.slice(0, 2).toUpperCase();
  const displayDate = post.published_at ?? post.created_at;
  const postUrl = `${getSiteUrl()}/posts/${post.slug}`;
  const cleanHtml = sanitizePostHtml(post.content_html);

  const articleJsonLd = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: post.title,
    description: post.excerpt,
    datePublished: post.published_at ?? post.created_at,
    dateModified: post.updated_at,
    inLanguage: "om",
    mainEntityOfPage: postUrl,
    image: post.cover_image_url ? [post.cover_image_url] : undefined,
    author: {
      "@type": "Person",
      name: authorName,
      url: `${getSiteUrl()}/writer/${post.author.username}`,
    },
    publisher: {
      "@type": "Organization",
      name: dict.brand.name,
    },
  };

  return (
    <article className="mx-auto max-w-3xl space-y-8">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(articleJsonLd).replace(/</g, "\\u003c"),
        }}
      />
      <header className="space-y-4">
        <div className="flex flex-wrap items-center gap-3 text-sm text-muted-foreground">
          <Link href={`/category/${post.category_slug}`}>
            <Badge variant="secondary">{categoryName}</Badge>
          </Link>
          <span className="inline-flex items-center gap-1">
            <Clock className="size-4" aria-hidden="true" />
            {post.reading_time_minutes} {dict.home.minuteRead}
          </span>
          <time dateTime={displayDate}>{formatDate(displayDate, "om")}</time>
        </div>

        <h1 className="text-3xl font-bold leading-tight tracking-tight sm:text-4xl">
          {post.title}
        </h1>

        {post.excerpt && (
          <p className="text-lg leading-relaxed text-muted-foreground">
            {post.excerpt}
          </p>
        )}

        <div className="flex items-center gap-3 pt-2">
          <Link
            href={`/writer/${post.author.username}`}
            className="flex items-center gap-3 hover:opacity-85"
          >
            <Avatar className="size-10">
              {post.author.avatar_url && (
                <AvatarImage src={post.author.avatar_url} alt={authorName} />
              )}
              <AvatarFallback>{initials}</AvatarFallback>
            </Avatar>
            <div>
              <p className="text-sm font-semibold text-foreground">{authorName}</p>
              <p className="text-xs text-muted-foreground">
                @{post.author.username} · {dict.roles[post.author.role]}
              </p>
            </div>
          </Link>
        </div>
      </header>

      {post.cover_image_url && (
        <div className="relative aspect-16/9 w-full overflow-hidden rounded-xl border border-border bg-muted">
          <Image
            src={post.cover_image_url}
            alt={post.title}
            fill
            priority
            sizes="(max-width: 768px) 100vw, 768px"
            className="object-cover"
          />
        </div>
      )}

      <div
        className="article-prose"
        dangerouslySetInnerHTML={{ __html: cleanHtml }}
      />

      {post.tags.length > 0 && (
        <div className="flex flex-wrap gap-2 pt-2">
          {post.tags.map((tag) => (
            <Badge key={tag} variant="outline">
              #{tag}
            </Badge>
          ))}
        </div>
      )}

      {post.sources.length > 0 && (
        <section
          aria-labelledby="sources-heading"
          className="rounded-xl border border-border bg-card p-6"
        >
          <div className="mb-3 flex items-center gap-2">
            <BookMarked className="size-4 text-primary" aria-hidden="true" />
            <h2 id="sources-heading" className="text-lg font-semibold">
              {dict.post.sourcesHeading}
            </h2>
          </div>
          <ul className="list-disc space-y-1.5 pl-5 text-sm text-muted-foreground">
            {post.sources.map((source) => {
              const isUrl =
                source.startsWith("https://") || source.startsWith("http://");
              return (
                <li key={source} className="break-words">
                  {isUrl ? (
                    <a
                      href={source}
                      target="_blank"
                      rel="noopener noreferrer nofollow"
                      className="text-primary underline underline-offset-4"
                    >
                      {source}
                    </a>
                  ) : (
                    source
                  )}
                </li>
              );
            })}
          </ul>
        </section>
      )}

      <Separator id="engagement" />

      <div className="space-y-6 rounded-2xl border border-border bg-card/50 p-5 sm:p-6">
        <ShareButtons url={postUrl} title={post.title} />

        <Separator />

        <Suspense fallback={<div className="h-24 animate-pulse rounded-xl bg-muted" />}>
          <PostEngagement postId={post.id} postSlug={post.slug} />
        </Suspense>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">{dict.post.aboutAuthor}</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-4 sm:flex-row sm:items-center">
          <Avatar className="size-14">
            {post.author.avatar_url && (
              <AvatarImage src={post.author.avatar_url} alt={authorName} />
            )}
            <AvatarFallback>{initials}</AvatarFallback>
          </Avatar>
          <div className="space-y-1">
            <Link
              href={`/writer/${post.author.username}`}
              className="text-base font-semibold hover:text-primary hover:underline"
            >
              {authorName}
            </Link>
            <p className="text-xs text-muted-foreground">
              @{post.author.username} · {dict.roles[post.author.role]}
            </p>
            {post.author.bio && (
              <p className="text-sm text-muted-foreground">{post.author.bio}</p>
            )}
          </div>
        </CardContent>
      </Card>

      {related.length > 0 && (
        <section className="space-y-4 pt-4">
          <h2 className="text-2xl font-bold tracking-tight">
            {dict.post.relatedPosts}
          </h2>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {related.map((item) => (
              <PostCard key={item.id} post={item} />
            ))}
          </div>
        </section>
      )}
    </article>
  );
}

export default function PostPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const dict = getDictionary("om");

  return (
    <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-10">
      <Suspense fallback={<div className="text-sm text-muted-foreground">{dict.common.loading}</div>}>
        <PostDetail params={params} />
      </Suspense>
    </main>
  );
}
