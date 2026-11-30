"use server";

import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { getCurrentSession } from "@/lib/auth/session";
import { assertActionActiveUser } from "@/lib/auth/guards";
import { canCommentOrLike, canModerate } from "@/lib/auth/permissions";
import {
  createCommentSchema,
  deleteCommentSchema,
  toggleLikeSchema,
} from "@/lib/interactions/schemas";
import { sanitizePlainText } from "@/lib/security/sanitize";
import { consumeRateLimit } from "@/lib/security/rate-limit";
import { getDictionary } from "@/i18n";

const VISITOR_COOKIE_NAME = "boriif_visitor";

async function getOrCreateVisitorId(): Promise<string> {
  const cookieStore = await cookies();
  const existing = cookieStore.get(VISITOR_COOKIE_NAME)?.value?.trim();
  if (existing && /^[a-zA-Z0-9_-]{12,64}$/.test(existing)) {
    return existing;
  }

  const created = crypto.randomUUID();
  cookieStore.set(VISITOR_COOKIE_NAME, created, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: 60 * 60 * 24 * 365,
    path: "/",
  });
  return created;
}

export async function toggleLikeAction(
  postId: string,
  postSlug: string
): Promise<{ ok: boolean; liked?: boolean; likesCount?: number; error?: string }> {
  const dict = getDictionary("om");
  const parsed = toggleLikeSchema.safeParse({ postId });
  if (!parsed.success) {
    return { ok: false, error: dict.common.errorTitle };
  }

  const session = await getCurrentSession();
  const supabase = await createClient();
  const admin = createAdminClient();
  const db = admin ?? supabase;

  if (!db) {
    return { ok: false, error: dict.auth.setupRequired };
  }

  let liked = false;

  if (session) {
    if (session.profile && !canCommentOrLike(session.profile)) {
      return { ok: false, error: dict.auth.suspendedNotice };
    }

    const { data: existing } = await db
      .from("post_likes")
      .select("id")
      .eq("post_id", parsed.data.postId)
      .eq("user_id", session.userId)
      .maybeSingle();

    if (existing) {
      const { error } = await db
        .from("post_likes")
        .delete()
        .eq("post_id", parsed.data.postId)
        .eq("user_id", session.userId);
      if (error) return { ok: false, error: error.message };
      liked = false;
    } else {
      const { error } = await db.from("post_likes").insert({
        post_id: parsed.data.postId,
        user_id: session.userId,
      });
      if (error) return { ok: false, error: error.message };
      liked = true;
    }
  } else {
    if (!admin) {
      return { ok: false, error: dict.auth.setupRequired };
    }

    const visitorId = await getOrCreateVisitorId();
    const { data: existing } = await admin
      .from("post_likes")
      .select("id")
      .eq("post_id", parsed.data.postId)
      .eq("guest_id", visitorId)
      .maybeSingle();

    if (existing) {
      const { error } = await admin
        .from("post_likes")
        .delete()
        .eq("post_id", parsed.data.postId)
        .eq("guest_id", visitorId);
      if (error) return { ok: false, error: error.message };
      liked = false;
    } else {
      const { error } = await admin.from("post_likes").insert({
        post_id: parsed.data.postId,
        guest_id: visitorId,
      });
      if (error) return { ok: false, error: error.message };
      liked = true;
    }
  }

  const { count } = await db
    .from("post_likes")
    .select("*", { count: "exact", head: true })
    .eq("post_id", parsed.data.postId);

  revalidatePath(`/posts/${postSlug}`);
  revalidatePath("/");
  return { ok: true, liked, likesCount: count ?? 0 };
}

export async function createCommentAction(input: {
  postId: string;
  postSlug: string;
  parentId?: string | null;
  guestName?: string;
  body: string;
}): Promise<{ ok: boolean; error?: string }> {
  const dict = getDictionary("om");

  const parsed = createCommentSchema.safeParse({
    postId: input.postId,
    parentId: input.parentId ?? null,
    guestName: input.guestName,
    body: input.body,
  });

  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? dict.common.errorTitle,
    };
  }

  const cleanBody = sanitizePlainText(parsed.data.body);
  if (cleanBody.length < 2) {
    return { ok: false, error: dict.post.commentPlaceholder };
  }

  const session = await getCurrentSession();
  const supabase = await createClient();
  const admin = createAdminClient();

  if (session) {
    if (session.profile && !canCommentOrLike(session.profile)) {
      return { ok: false, error: dict.auth.suspendedNotice };
    }
    if (!supabase) {
      return { ok: false, error: dict.auth.setupRequired };
    }

    const allowedByRateLimit = await consumeRateLimit(supabase, "comment_create");
    if (!allowedByRateLimit) {
      return { ok: false, error: dict.security.rateLimited };
    }

    if (parsed.data.parentId) {
      const { data: parent } = await supabase
        .from("comments")
        .select("id, post_id, parent_id")
        .eq("id", parsed.data.parentId)
        .maybeSingle();

      if (!parent || parent.post_id !== parsed.data.postId || parent.parent_id !== null) {
        return { ok: false, error: dict.common.errorTitle };
      }
    }

    const { error } = await supabase.from("comments").insert({
      post_id: parsed.data.postId,
      author_id: session.userId,
      parent_id: parsed.data.parentId ?? null,
      body: cleanBody,
    });

    if (error) {
      return { ok: false, error: error.message };
    }
  } else {
    if (!admin) {
      return { ok: false, error: dict.auth.setupRequired };
    }

    const { data: post } = await admin
      .from("posts")
      .select("id, status, is_hidden")
      .eq("id", parsed.data.postId)
      .maybeSingle();

    if (!post || post.status !== "published" || post.is_hidden) {
      return { ok: false, error: dict.common.errorTitle };
    }

    const visitorId = await getOrCreateVisitorId();
    const fiveMinsAgo = new Date(Date.now() - 5 * 60 * 1000).toISOString();
    const { count: recentCount } = await admin
      .from("comments")
      .select("*", { count: "exact", head: true })
      .eq("guest_id", visitorId)
      .gte("created_at", fiveMinsAgo);

    if ((recentCount ?? 0) >= 10) {
      return { ok: false, error: dict.security.rateLimited };
    }

    if (parsed.data.parentId) {
      const { data: parent } = await admin
        .from("comments")
        .select("id, post_id, parent_id")
        .eq("id", parsed.data.parentId)
        .maybeSingle();

      if (!parent || parent.post_id !== parsed.data.postId || parent.parent_id !== null) {
        return { ok: false, error: dict.common.errorTitle };
      }
    }

    const cleanGuestName = sanitizePlainText(parsed.data.guestName ?? "");

    const { error } = await admin.from("comments").insert({
      post_id: parsed.data.postId,
      author_id: null,
      guest_name: cleanGuestName || null,
      guest_id: visitorId,
      parent_id: parsed.data.parentId ?? null,
      body: cleanBody,
    });

    if (error) {
      return { ok: false, error: error.message };
    }
  }

  revalidatePath(`/posts/${input.postSlug}`);
  revalidatePath("/");
  return { ok: true };
}

export async function deleteCommentAction(
  commentId: string,
  postSlug: string
): Promise<{ ok: boolean; error?: string }> {
  const dict = getDictionary("om");
  const parsed = deleteCommentSchema.safeParse({ commentId });
  if (!parsed.success) {
    return { ok: false, error: dict.common.errorTitle };
  }

  const session = await assertActionActiveUser();
  const supabase = await createClient();
  if (!supabase) {
    return { ok: false, error: dict.auth.setupRequired };
  }

  const { data: comment } = await supabase
    .from("comments")
    .select("id, author_id")
    .eq("id", parsed.data.commentId)
    .maybeSingle();

  if (
    !comment ||
    (comment.author_id !== session.userId && !canModerate(session.profile))
  ) {
    return { ok: false, error: dict.common.errorTitle };
  }

  const { error } = await supabase
    .from("comments")
    .delete()
    .eq("id", comment.id);

  if (error) {
    return { ok: false, error: error.message };
  }

  revalidatePath(`/posts/${postSlug}`);
  revalidatePath("/");
  return { ok: true };
}
