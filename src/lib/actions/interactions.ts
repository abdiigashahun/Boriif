"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { assertActionActiveUser } from "@/lib/auth/guards";
import { canModerate } from "@/lib/auth/permissions";
import {
  createCommentSchema,
  deleteCommentSchema,
  toggleLikeSchema,
} from "@/lib/interactions/schemas";
import { sanitizePlainText } from "@/lib/security/sanitize";
import { consumeRateLimit } from "@/lib/security/rate-limit";
import { getDictionary } from "@/i18n";

export async function toggleLikeAction(
  postId: string,
  postSlug: string
): Promise<{ ok: boolean; liked?: boolean; error?: string }> {
  const dict = getDictionary("om");
  const parsed = toggleLikeSchema.safeParse({ postId });
  if (!parsed.success) {
    return { ok: false, error: dict.common.errorTitle };
  }

  const session = await assertActionActiveUser();
  const supabase = await createClient();
  if (!supabase) {
    return { ok: false, error: dict.auth.setupRequired };
  }

  const { data: existing } = await supabase
    .from("post_likes")
    .select("post_id")
    .eq("post_id", parsed.data.postId)
    .eq("user_id", session.userId)
    .maybeSingle();

  if (existing) {
    const { error } = await supabase
      .from("post_likes")
      .delete()
      .eq("post_id", parsed.data.postId)
      .eq("user_id", session.userId);

    if (error) return { ok: false, error: error.message };
    revalidatePath(`/posts/${postSlug}`);
    return { ok: true, liked: false };
  }

  const { error } = await supabase.from("post_likes").insert({
    post_id: parsed.data.postId,
    user_id: session.userId,
  });

  if (error) return { ok: false, error: error.message };
  revalidatePath(`/posts/${postSlug}`);
  return { ok: true, liked: true };
}

export async function createCommentAction(input: {
  postId: string;
  postSlug: string;
  parentId?: string | null;
  body: string;
}): Promise<{ ok: boolean; error?: string }> {
  const dict = getDictionary("om");
  const session = await assertActionActiveUser();

  const parsed = createCommentSchema.safeParse({
    postId: input.postId,
    parentId: input.parentId ?? null,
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

  const supabase = await createClient();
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

  revalidatePath(`/posts/${input.postSlug}`);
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
  return { ok: true };
}
