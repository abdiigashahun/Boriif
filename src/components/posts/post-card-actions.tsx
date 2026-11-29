"use client";

import { useState } from "react";
import Link from "next/link";
import { Check, Heart, MessageCircle, Share2 } from "lucide-react";
import { getDictionary } from "@/i18n";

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
  const [copied, setCopied] = useState(false);

  async function handleShare() {
    const shareUrl = `${window.location.origin}/posts/${slug}`;
    if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
      try {
        await navigator.share({ title, url: shareUrl });
        return;
      } catch {
        // Fallback to copy link if user cancels or share fails
      }
    }

    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard API unavailable
    }
  }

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

      <button
        type="button"
        onClick={() => void handleShare()}
        className="inline-flex cursor-pointer items-center gap-1.5 transition-colors hover:text-primary"
        aria-label={dict.post.shareAction}
      >
        {copied ? (
          <>
            <Check className="size-3.5 text-accent-foreground" aria-hidden="true" />
            <span>{dict.post.linkCopied}</span>
          </>
        ) : (
          <>
            <Share2 className="size-3.5" aria-hidden="true" />
            <span>{dict.post.shareAction}</span>
          </>
        )}
      </button>
    </div>
  );
}
