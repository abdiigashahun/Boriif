import { cookies } from "next/headers";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { getCurrentSession } from "@/lib/auth/session";
import { canModerate } from "@/lib/auth/permissions";
import { LikeButton } from "@/components/posts/like-button";
import { ReportButton } from "@/components/posts/report-button";
import {
  CommentsSection,
  type CommentItem,
} from "@/components/posts/comments-section";

interface RawCommentRow {
  id: string;
  post_id: string;
  author_id: string | null;
  guest_name: string | null;
  parent_id: string | null;
  body: string;
  created_at: string;
  author:
    | {
        id: string;
        username: string;
        full_name: string;
        avatar_url: string | null;
      }
    | {
        id: string;
        username: string;
        full_name: string;
        avatar_url: string | null;
      }[]
    | null;
}

export async function PostEngagement({
  postId,
  postSlug,
}: {
  postId: string;
  postSlug: string;
}) {
  const session = await getCurrentSession();
  const supabase = await createClient();
  const admin = createAdminClient();
  const visitorId = !session
    ? (await cookies()).get("boriif_visitor")?.value?.trim()
    : undefined;

  let likesCount = 0;
  let hasLiked = false;
  const commentTree: CommentItem[] = [];

  if (supabase) {
    const likeCheckClient = session ? supabase : admin;

    const [{ count }, likedRow, { data: commentRows }] = await Promise.all([
      supabase
        .from("post_likes")
        .select("*", { count: "exact", head: true })
        .eq("post_id", postId),
      session
        ? supabase
            .from("post_likes")
            .select("id")
            .eq("post_id", postId)
            .eq("user_id", session.userId)
            .maybeSingle()
        : visitorId && likeCheckClient
          ? likeCheckClient
              .from("post_likes")
              .select("id")
              .eq("post_id", postId)
              .eq("guest_id", visitorId)
              .maybeSingle()
          : Promise.resolve({ data: null }),
      supabase
        .from("comments")
        .select(
          `
          id,
          post_id,
          author_id,
          guest_name,
          parent_id,
          body,
          created_at,
          author:profiles!author_id (
            id,
            username,
            full_name,
            avatar_url
          )
        `
        )
        .eq("post_id", postId)
        .eq("is_hidden", false)
        .order("created_at", { ascending: true }),
    ]);

    likesCount = count ?? 0;
    hasLiked = Boolean(likedRow?.data);

    const byId = new Map<string, CommentItem>();
    const rows = (commentRows ?? []) as RawCommentRow[];

    for (const row of rows) {
      const rawAuthor = Array.isArray(row.author) ? row.author[0] : row.author;
      const item: CommentItem = {
        id: row.id,
        post_id: row.post_id,
        author_id: row.author_id,
        guest_name: row.guest_name,
        parent_id: row.parent_id,
        body: row.body,
        created_at: row.created_at,
        author: rawAuthor
          ? {
              id: rawAuthor.id,
              username: rawAuthor.username,
              full_name: rawAuthor.full_name,
              avatar_url: rawAuthor.avatar_url,
            }
          : null,
        replies: [],
      };
      byId.set(item.id, item);
      if (!item.parent_id) {
        commentTree.push(item);
      }
    }

    for (const item of byId.values()) {
      if (item.parent_id) {
        const parent = byId.get(item.parent_id);
        if (parent) {
          parent.replies.push(item);
        }
      }
    }
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center gap-3">
        <LikeButton
          postId={postId}
          postSlug={postSlug}
          initialCount={likesCount}
          initialLiked={hasLiked}
          isSuspended={Boolean(session?.profile?.is_suspended)}
        />
        <ReportButton
          targetType="post"
          targetId={postId}
          postSlug={postSlug}
          isAuthenticated={Boolean(session)}
          isSuspended={Boolean(session?.profile?.is_suspended)}
        />
      </div>

      <CommentsSection
        postId={postId}
        postSlug={postSlug}
        comments={commentTree}
        currentUserId={session?.userId ?? null}
        isModerator={canModerate(session?.profile ?? null)}
        isSuspended={Boolean(session?.profile?.is_suspended)}
      />
    </div>
  );
}
