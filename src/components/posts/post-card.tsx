import Link from "next/link";
import Image from "next/image";
import { Clock } from "lucide-react";
import { getDictionary } from "@/i18n";
import { formatDate } from "@/lib/utils";
import type { PublicPost } from "@/lib/posts/public-queries";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { PostCardActions } from "@/components/posts/post-card-actions";

export function PostCard({
  post,
  featured = false,
}: {
  post: PublicPost;
  featured?: boolean;
}) {
  const dict = getDictionary("om");
  const categoryName = dict.categories[post.category_slug]?.name ?? post.category_slug;
  const authorName = post.author.full_name || post.author.username;
  const initials = authorName.slice(0, 2).toUpperCase();
  const displayDate = post.published_at ?? post.created_at;

  return (
    <Card className="flex h-full flex-col overflow-hidden transition-shadow hover:shadow-md">
      {post.cover_image_url && (
        <Link
          href={`/posts/${post.slug}`}
          className="relative block aspect-16/9 w-full overflow-hidden bg-muted"
        >
          <Image
            src={post.cover_image_url}
            alt={post.title}
            fill
            sizes={featured ? "(max-width: 768px) 100vw, 50vw" : "(max-width: 768px) 100vw, 33vw"}
            className="object-cover transition-transform duration-300 hover:scale-[1.02]"
          />
        </Link>
      )}

      <CardHeader className="flex-1 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Link href={`/category/${post.category_slug}`}>
            <Badge variant="secondary" className="hover:bg-secondary/80">
              {categoryName}
            </Badge>
          </Link>
          <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
            <Clock className="size-3.5" aria-hidden="true" />
            {post.reading_time_minutes} {dict.home.minuteRead}
          </span>
        </div>

        <CardTitle className={featured ? "text-xl sm:text-2xl" : "text-lg"}>
          <Link
            href={`/posts/${post.slug}`}
            className="hover:text-primary hover:underline"
          >
            {post.title}
          </Link>
        </CardTitle>

        {post.excerpt && (
          <p className="line-clamp-3 text-sm leading-relaxed text-muted-foreground">
            {post.excerpt}
          </p>
        )}
      </CardHeader>

      <CardContent className="pt-0">
        {post.tags.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {post.tags.slice(0, 3).map((tag) => (
              <span
                key={tag}
                className="rounded-md bg-muted px-2 py-0.5 text-xs text-muted-foreground"
              >
                #{tag}
              </span>
            ))}
          </div>
        )}
      </CardContent>

      <CardFooter className="mt-auto flex items-center justify-between gap-2 border-t border-border/60 pt-4 text-xs text-muted-foreground">
        <Link
          href={`/writer/${post.author.username}`}
          className="flex items-center gap-2 font-medium text-foreground hover:text-primary"
        >
          <Avatar className="size-6">
            {post.author.avatar_url && (
              <AvatarImage src={post.author.avatar_url} alt={authorName} />
            )}
            <AvatarFallback className="text-[10px]">{initials}</AvatarFallback>
          </Avatar>
          <span>{authorName}</span>
        </Link>
        <time dateTime={displayDate}>{formatDate(displayDate, "om")}</time>
      </CardFooter>

      <PostCardActions
        postId={post.id}
        slug={post.slug}
        title={post.title}
        likesCount={post.likes_count}
        commentsCount={post.comments_count}
      />
    </Card>
  );
}
