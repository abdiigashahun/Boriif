import { Suspense } from "react";
import Link from "next/link";
import { ArrowRight, BookOpen, PenSquare } from "lucide-react";
import { CATEGORY_SLUGS, getDictionary } from "@/i18n";
import { getSiteUrl } from "@/lib/env";
import { getHomePosts } from "@/lib/posts/public-queries";
import { PostCard } from "@/components/posts/post-card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

async function HomeFeed() {
  const dict = getDictionary("om");
  const { featured, latest } = await getHomePosts();

  if (featured.length === 0 && latest.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>{dict.home.noPostsTitle}</CardTitle>
          <CardDescription>{dict.home.noPostsSubtitle}</CardDescription>
        </CardHeader>
      </Card>
    );
  }

  return (
    <div className="space-y-12">
      {featured.length > 0 && (
        <section className="space-y-5">
          <h2 className="text-2xl font-bold tracking-tight">
            {dict.home.featuredTitle}
          </h2>
          <div className="grid gap-6 md:grid-cols-2">
            {featured.map((post) => (
              <PostCard key={post.id} post={post} featured />
            ))}
          </div>
        </section>
      )}

      {latest.length > 0 && (
        <section id="latest" className="space-y-5">
          <h2 className="text-2xl font-bold tracking-tight">
            {dict.home.latestTitle}
          </h2>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {latest.map((post) => (
              <PostCard key={post.id} post={post} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

export default function HomePage() {
  const dict = getDictionary("om");
  const siteUrl = getSiteUrl();

  const websiteJsonLd = {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: dict.brand.name,
    description: dict.brand.description,
    url: siteUrl,
    inLanguage: "om",
  };

  return (
    <main className="mx-auto w-full max-w-5xl flex-1 space-y-14 px-4 py-10 sm:py-14">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(websiteJsonLd).replace(/</g, "\\u003c"),
        }}
      />
      <section className="rounded-2xl border border-border bg-card p-6 shadow-xs sm:p-10">
        <div className="max-w-2xl space-y-5">
          <Badge variant="secondary">{dict.home.heroBadge}</Badge>
          <h1 className="text-3xl font-bold tracking-tight sm:text-5xl">
            {dict.home.heroTitle}
          </h1>
          <p className="text-base leading-relaxed text-muted-foreground sm:text-lg">
            {dict.home.heroSubtitle}
          </p>
          <div className="flex flex-wrap items-center gap-3 pt-1">
            <Button asChild size="lg">
              <a href="#categories">
                <BookOpen className="size-4" />
                {dict.home.startReading}
              </a>
            </Button>
            <Button asChild variant="outline" size="lg">
              <Link href="/write">
                <PenSquare className="size-4" />
                {dict.home.startWriting}
              </Link>
            </Button>
          </div>
        </div>
      </section>

      <Suspense
        fallback={
          <div className="grid gap-6 md:grid-cols-2">
            <div className="h-64 animate-pulse rounded-xl bg-muted" />
            <div className="h-64 animate-pulse rounded-xl bg-muted" />
          </div>
        }
      >
        <HomeFeed />
      </Suspense>

      <section id="categories" className="space-y-5">
        <h2 className="text-2xl font-bold tracking-tight">
          {dict.home.categoriesTitle}
        </h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {CATEGORY_SLUGS.map((slug) => {
            const cat = dict.categories[slug];
            return (
              <Link key={slug} href={`/category/${slug}`} className="group block h-full">
                <Card className="h-full transition-colors group-hover:border-primary/60">
                  <CardHeader>
                    <div className="flex items-center justify-between gap-2">
                      <CardTitle className="group-hover:text-primary">
                        {cat.name}
                      </CardTitle>
                      <ArrowRight
                        className="size-4 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-primary"
                        aria-hidden="true"
                      />
                    </div>
                    <CardDescription>{cat.description}</CardDescription>
                  </CardHeader>
                </Card>
              </Link>
            );
          })}
        </div>
      </section>
    </main>
  );
}
