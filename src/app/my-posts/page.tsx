import { Suspense } from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { PenSquare } from "lucide-react";
import { getDictionary } from "@/i18n";
import { requireActiveSession } from "@/lib/auth/guards";
import { DIRECT_PUBLISH_THRESHOLD, canPublishDirectly } from "@/lib/auth/permissions";
import { getMyPosts } from "@/lib/posts/queries";
import { formatDate } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

const dict = getDictionary("om");

export const metadata: Metadata = {
  title: dict.editor.myPostsTitle,
};

async function MyPostsContent() {
  const session = await requireActiveSession("/auth/sign-in?next=/my-posts");
  const posts = await getMyPosts(session.userId);
  const direct = canPublishDirectly(session.profile);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
            {dict.editor.myPostsTitle}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {dict.editor.myPostsSubtitle}
          </p>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <Badge variant={direct ? "success" : "secondary"}>
              {direct
                ? dict.editor.directPublishBadge
                : `${dict.editor.approvedProgress}: ${session.profile.approved_posts_count} / ${DIRECT_PUBLISH_THRESHOLD}`}
            </Badge>
          </div>
        </div>

        <Button asChild>
          <Link href="/write">
            <PenSquare className="size-4" />
            {dict.editor.newPost}
          </Link>
        </Button>
      </div>

      {posts.length === 0 ? (
        <Card>
          <CardHeader>
            <CardTitle>{dict.editor.myPostsEmpty}</CardTitle>
            <CardDescription>{dict.home.noPostsSubtitle}</CardDescription>
          </CardHeader>
        </Card>
      ) : (
        <div className="grid gap-4">
          {posts.map((post) => (
            <Card key={post.id}>
              <CardHeader>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge
                      variant={
                        post.status === "published"
                          ? "success"
                          : post.status === "rejected"
                            ? "destructive"
                            : "secondary"
                      }
                    >
                      {dict.status[post.status]}
                    </Badge>
                    <Badge variant="outline">
                      {dict.categories[post.category_slug]?.name ?? post.category_slug}
                    </Badge>
                  </div>
                  <span className="text-xs text-muted-foreground">
                    {formatDate(post.updated_at, "om")}
                  </span>
                </div>
                <CardTitle className="mt-2">
                  <Link href={`/write/${post.id}`} className="hover:text-primary hover:underline">
                    {post.title || dict.editor.untitledPost}
                  </Link>
                </CardTitle>
                {post.excerpt && <CardDescription>{post.excerpt}</CardDescription>}
              </CardHeader>
              <CardContent className="flex flex-wrap items-center gap-3">
                <Button asChild variant="outline" size="sm">
                  <Link href={`/write/${post.id}`}>{dict.common.edit}</Link>
                </Button>
                {post.status === "published" && (
                  <Button asChild variant="ghost" size="sm">
                    <Link href={`/posts/${post.slug}`}>{dict.post.viewPublished}</Link>
                  </Button>
                )}
                {post.status === "rejected" && post.rejection_reason && (
                  <p className="text-xs text-destructive">
                    {dict.editor.rejectedReasonTitle}: {post.rejection_reason}
                  </p>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

export default function MyPostsPage() {
  return (
    <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-10">
      <Suspense fallback={<div className="text-sm text-muted-foreground">{dict.common.loading}</div>}>
        <MyPostsContent />
      </Suspense>
    </main>
  );
}
