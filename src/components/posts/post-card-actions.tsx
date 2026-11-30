"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { Heart, MessageCircle, Share2 } from "lucide-react";
import { getDictionary } from "@/i18n";
import { getSiteUrl } from "@/lib/env";
import { toggleLikeAction } from "@/lib/actions/interactions";
import { ShareButtons } from "@/components/posts/share-buttons";
import { cn } from "@/lib/utils";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

interface PostCardActionsProps {
  postId: string;
  slug: string;
  title: string;
  likesCount: number;
  commentsCount: number;
}

export function PostCardActions({
  postId,
  slug,
  title,
  likesCount: initialLikes,
  commentsCount,
}: PostCardActionsProps) {
  const dict = getDictionary("om");
  const [open, setOpen] = useState(false);
  const [liked, setLiked] = useState(false);
  const [likesCount, setLikesCount] = useState(initialLikes);
  const [isPending, startTransition] = useTransition();

  const shareUrl =
    typeof window !== "undefined"
      ? `${window.location.origin}/posts/${slug}`
      : `${getSiteUrl()}/posts/${slug}`;

  function handleQuickLike() {
    if (isPending) return;
    const prevLiked = liked;
    const prevCount = likesCount;
    setLiked(!prevLiked);
    setLikesCount(prevLiked ? Math.max(0, prevCount - 1) : prevCount + 1);

    startTransition(async () => {
      const res = await toggleLikeAction(postId, slug);
      if (!res.ok) {
        setLiked(prevLiked);
        setLikesCount(prevCount);
        return;
      }
      if (typeof res.liked === "boolean") setLiked(res.liked);
      if (typeof res.likesCount === "number") setLikesCount(res.likesCount);
    });
  }

  return (
    <div className="flex w-full items-center justify-between gap-2 border-t border-border/60 px-6 py-3 text-xs text-muted-foreground">
      <div className="flex items-center gap-4">
        <button
          type="button"
          onClick={handleQuickLike}
          disabled={isPending}
          aria-pressed={liked}
          className={cn(
            "inline-flex cursor-pointer items-center gap-1.5 transition-colors hover:text-primary",
            liked && "font-semibold text-primary"
          )}
          aria-label={`${dict.post.likeAction} (${likesCount})`}
        >
          <Heart className={cn("size-3.5", liked && "fill-current")} aria-hidden="true" />
          <span>
            {liked ? dict.post.unlikeAction : dict.post.likeAction} ({likesCount})
          </span>
        </button>

        <Link
          href={`/posts/${slug}#comments-heading`}
          className="inline-flex items-center gap-1.5 transition-colors hover:text-primary"
          aria-label={`${dict.post.commentLabel} (${commentsCount})`}
        >
          <MessageCircle className="size-3.5" aria-hidden="true" />
          <span>
            {dict.post.commentLabel} ({commentsCount})
          </span>
        </Link>
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogTrigger asChild>
          <button
            type="button"
            className="inline-flex cursor-pointer items-center gap-1.5 transition-colors hover:text-primary"
            aria-label={dict.post.shareAction}
          >
            <Share2 className="size-3.5" aria-hidden="true" />
            <span>{dict.post.shareAction}</span>
          </button>
        </DialogTrigger>

        <DialogContent>
          <DialogHeader>
            <DialogTitle>{dict.post.shareTitle}</DialogTitle>
            <DialogDescription className="line-clamp-2 pt-1">
              {title}
            </DialogDescription>
          </DialogHeader>

          <div className="pt-3">
            <ShareButtons url={shareUrl} title={title} hideTitle />
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
