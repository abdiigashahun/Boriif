import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CATEGORY_SLUGS, getDictionary, type CategorySlug } from "@/i18n";
import { getPostsByCategory } from "@/lib/posts/public-queries";
import { PostCard } from "@/components/posts/post-card";
import { Badge } from "@/components/ui/badge";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

function isValidCategorySlug(slug: string): slug is CategorySlug {
  return (CATEGORY_SLUGS as readonly string[]).includes(slug);
}

export function generateStaticParams() {
  return CATEGORY_SLUGS.map((slug) => ({ slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  if (!isValidCategorySlug(slug)) return {};
  const dict = getDictionary("om");
  const category = dict.categories[slug];
  return {
    title: category.name,
    description: category.description,
  };
}

async function CategoryFeed({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  if (!isValidCategorySlug(slug)) {
    notFound();
  }

  const dict = getDictionary("om");
  const category = dict.categories[slug];
  const posts = await getPostsByCategory(slug);

  return (
    <div className="space-y-8">
      <header className="space-y-3 border-b border-border pb-6">
        <Badge variant="secondary">{dict.nav.categories}</Badge>
        <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
          {category.name}
        </h1>
        <p className="max-w-2xl text-base text-muted-foreground">
          {category.description}
        </p>
      </header>

      {posts.length === 0 ? (
        <Card>
          <CardHeader>
            <CardTitle>{dict.home.noCategoryPosts}</CardTitle>
            <CardDescription>{dict.home.noPostsSubtitle}</CardDescription>
          </CardHeader>
        </Card>
      ) : (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {posts.map((post) => (
            <PostCard key={post.id} post={post} />
          ))}
        </div>
      )}
    </div>
  );
}

export default function CategoryPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const dict = getDictionary("om");

  return (
    <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-10">
      <Suspense fallback={<div className="text-sm text-muted-foreground">{dict.common.loading}</div>}>
        <CategoryFeed params={params} />
      </Suspense>
    </main>
  );
}
