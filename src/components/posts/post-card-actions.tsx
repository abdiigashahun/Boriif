"use client";

import { useState } from "react";
import Link from "next/link";
import { Heart, MessageCircle, Share2 } from "lucide-react";
import { getDictionary } from "@/i18n";
import { getSiteUrl } from "@/lib/env";
import { ShareButtons } from "@/components/posts/share-buttons";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

interface PostCardActionsProps {
  slug: string;
  title: string;
  likesCount: number;
  commentsCount: number;
}

export function PostCardActions({
  slug,
  title,
  likesCount,
  commentsCount,
}: PostCardActionsProps) {
  const dict = getDictionary("om");
  const [open, setOpen] = useState(false);

  const shareUrl =
    typeof window !== "undefined"
      ? `${window.location.origin}/posts/${slug}`
      : `${getSiteUrl()}/posts/${slug}`;

  return (
    <div className="flex w-full items-center justify-between gap-2 border-t border-border/60 px-6 py-3 text-xs text-muted-foreground">
      <div className="flex items-center gap-4">
        <Link
          href={`/posts/${slug}#engagement`}
          className="inline-flex items-center gap-1.5 transition-colors hover:text-primary"
          aria-label={`${dict.post.likeAction} (${likesCount})`}
        >
          <Heart className="size-3.5" aria-hidden="true" />
          <span>
            {dict.post.likeAction} ({likesCount})
          </span>
        </Link>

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
