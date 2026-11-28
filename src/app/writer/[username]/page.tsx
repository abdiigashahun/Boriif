import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getDictionary } from "@/i18n";
import { getWriterProfileAndPosts } from "@/lib/posts/public-queries";
import { PostCard } from "@/components/posts/post-card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ username: string }>;
}): Promise<Metadata> {
  const { username } = await params;
  return {
    title: `@${username}`,
  };
}

async function WriterProfileContent({
  params,
}: {
  params: Promise<{ username: string }>;
}) {
  const { username } = await params;
  const { writer, posts } = await getWriterProfileAndPosts(username);

  if (!writer) {
    notFound();
  }

  const dict = getDictionary("om");
  const displayName = writer.full_name || writer.username;
  const initials = displayName.slice(0, 2).toUpperCase();

  return (
    <div className="space-y-10">
      <header className="flex flex-col gap-5 rounded-2xl border border-border bg-card p-6 sm:flex-row sm:items-center sm:p-8">
        <Avatar className="size-20">
          {writer.avatar_url && (
            <AvatarImage src={writer.avatar_url} alt={displayName} />
          )}
          <AvatarFallback className="text-xl">{initials}</AvatarFallback>
        </Avatar>
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
              {displayName}
            </h1>
            <Badge variant="secondary">{dict.roles[writer.role]}</Badge>
          </div>
          <p className="text-sm text-muted-foreground">@{writer.username}</p>
          {writer.bio && (
            <p className="max-w-2xl text-sm leading-relaxed text-foreground">
              {writer.bio}
            </p>
          )}
        </div>
      </header>

      <section className="space-y-5">
        <h2 className="text-2xl font-bold tracking-tight">
          {dict.post.writerArticles}
        </h2>
        {posts.length === 0 ? (
          <Card>
            <CardHeader>
              <CardTitle>{dict.post.writerEmpty}</CardTitle>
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
      </section>
    </div>
  );
}

export default function WriterPage({
  params,
}: {
  params: Promise<{ username: string }>;
}) {
  const dict = getDictionary("om");

  return (
    <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-10">
      <Suspense fallback={<div className="text-sm text-muted-foreground">{dict.common.loading}</div>}>
        <WriterProfileContent params={params} />
      </Suspense>
    </main>
  );
}
