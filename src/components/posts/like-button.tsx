"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { Heart } from "lucide-react";
import { getDictionary } from "@/i18n";
import { toggleLikeAction } from "@/lib/actions/interactions";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface LikeButtonProps {
  postId: string;
  postSlug: string;
  initialCount: number;
  initialLiked: boolean;
  isAuthenticated: boolean;
  isSuspended: boolean;
}

export function LikeButton({
  postId,
  postSlug,
  initialCount,
  initialLiked,
  isAuthenticated,
  isSuspended,
}: LikeButtonProps) {
  const dict = getDictionary("om");
  const [liked, setLiked] = useState(initialLiked);
  const [count, setCount] = useState(initialCount);
  const [isPending, startTransition] = useTransition();

  if (!isAuthenticated) {
    return (
      <Button asChild variant="outline" size="sm">
        <Link href={`/auth/sign-in?next=/posts/${postSlug}`}>
          <Heart className="size-4" aria-hidden="true" />
          <span>
            {dict.post.likeAction} ({count})
          </span>
        </Link>
      </Button>
    );
  }

  function handleToggle() {
    if (isSuspended || isPending) return;
    const prevLiked = liked;
    const prevCount = count;
    setLiked(!prevLiked);
    setCount(prevLiked ? Math.max(0, prevCount - 1) : prevCount + 1);

    startTransition(async () => {
      const res = await toggleLikeAction(postId, postSlug);
      if (!res.ok) {
        setLiked(prevLiked);
        setCount(prevCount);
      }
    });
  }

  return (
    <Button
      type="button"
      variant={liked ? "default" : "outline"}
      size="sm"
      onClick={handleToggle}
      disabled={isPending || isSuspended}
      aria-pressed={liked}
      aria-label={liked ? dict.post.unlikeAction : dict.post.likeAction}
    >
      <Heart className={cn("size-4", liked && "fill-current")} aria-hidden="true" />
      <span>
        {liked ? dict.post.unlikeAction : dict.post.likeAction} ({count})
      </span>
    </Button>
  );
}
