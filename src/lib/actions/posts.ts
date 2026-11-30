"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { assertActionActiveUser, assertActionModerator } from "@/lib/auth/guards";
import { canEditPost, canPublishDirectly, canWritePosts } from "@/lib/auth/permissions";
import {
  draftPostSchema,
  parseCommaTags,
  parseSourcesLines,
  publishPostSchema,
} from "@/lib/posts/schemas";
import {
  canTransitionPostStatus,
  moderationRejectSchema,
  resolveTargetStatusOnSubmit,
} from "@/lib/posts/workflow";
import { sanitizePlainText, sanitizePostHtml } from "@/lib/security/sanitize";
import { consumeRateLimit } from "@/lib/security/rate-limit";
import { verifyTurnstileToken } from "@/lib/security/turnstile";
import { estimateReadingTimeMinutes, slugify } from "@/lib/utils";
import { getDictionary } from "@/i18n";

export interface SaveDraftResult {
  ok: boolean;
  postId?: string;
  savedAt?: string;
  error?: string;
}

function generatePostSlug(title: string): string {
  const base = slugify(title) || "barruu";
  const suffix = crypto.randomUUID().slice(0, 6);
  return `${base.slice(0, 70)}-${suffix}`;
}

export async function saveDraftAction(input: {
  id?: string;
  title: string;
  excerpt: string;
  categorySlug: string;
  tagsRaw: string;
  sourcesRaw: string;
  contentHtml: string;
  coverImageUrl?: string;
}): Promise<SaveDraftResult> {
  const dict = getDictionary("om");
  const session = await assertActionActiveUser();

  if (!canWritePosts(session.profile)) {
    return { ok: false, error: dict.rules.mustAcceptNotice };
  }

  const parsed = draftPostSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? dict.common.errorTitle,
    };
  }

  const supabase = await createClient();
  if (!supabase) {
    return { ok: false, error: dict.auth.setupRequired };
  }
  const db = createAdminClient() ?? supabase;

  const cleanHtml = sanitizePostHtml(parsed.data.contentHtml);
  const cleanTitle = sanitizePlainText(parsed.data.title) || dict.editor.newPost;
  const cleanExcerpt = sanitizePlainText(parsed.data.excerpt);
  const tags = parseCommaTags(sanitizePlainText(parsed.data.tagsRaw));
  const sources = parseSourcesLines(sanitizePlainText(parsed.data.sourcesRaw));
  const readingTime = estimateReadingTimeMinutes(cleanHtml);
  const coverUrl = parsed.data.coverImageUrl?.trim() || null;

  if (parsed.data.id) {
    const { data: existing } = await db
      .from("posts")
      .select("id, author_id, status")
      .eq("id", parsed.data.id)
      .maybeSingle();

    if (!existing || !canEditPost(session.profile, existing.author_id)) {
      return { ok: false, error: dict.common.errorTitle };
    }

    const nextStatus = existing.status === "rejected" ? "draft" : existing.status;

    const { error } = await db
      .from("posts")
      .update({
        title: cleanTitle,
        excerpt: cleanExcerpt,
        category_slug: parsed.data.categorySlug,
        tags,
        sources,
        content_html: cleanHtml,
        cover_image_url: coverUrl,
        reading_time_minutes: readingTime,
        status: nextStatus,
      })
      .eq("id", existing.id);

    if (error) {
      return { ok: false, error: error.message };
    }

    revalidatePath("/my-posts");
    return {
      ok: true,
      postId: existing.id,
      savedAt: new Date().toISOString(),
    };
  }

  const { data: inserted, error } = await db
    .from("posts")
    .insert({
      author_id: session.userId,
      title: cleanTitle,
      slug: generatePostSlug(cleanTitle),
      excerpt: cleanExcerpt,
      category_slug: parsed.data.categorySlug,
      tags,
      sources,
      content_html: cleanHtml,
      cover_image_url: coverUrl,
      reading_time_minutes: readingTime,
      status: "draft",
    })
    .select("id")
    .single();

  if (error || !inserted) {
    return { ok: false, error: error?.message ?? dict.common.errorTitle };
  }

  revalidatePath("/my-posts");
  return {
    ok: true,
    postId: inserted.id,
    savedAt: new Date().toISOString(),
  };
}

export async function deleteDraftAction(postId: string): Promise<void> {
  const session = await assertActionActiveUser();
  const supabase = await createClient();
  if (!supabase) return;
  const db = createAdminClient() ?? supabase;

  const { data: existing } = await db
    .from("posts")
    .select("id, author_id, status")
    .eq("id", postId)
    .maybeSingle();

  if (!existing || !canEditPost(session.profile, existing.author_id)) {
    return;
  }

  if (existing.status !== "draft" && existing.status !== "rejected") {
    return;
  }

  await db.from("posts").delete().eq("id", postId);
  revalidatePath("/my-posts");
  redirect("/my-posts");
}

export interface SubmitPostResult {
  ok: boolean;
  postId?: string;
  slug?: string;
  status?: "pending" | "published";
  error?: string;
}

export async function submitPostAction(input: {
  id?: string;
  title: string;
  excerpt: string;
  categorySlug: string;
  tagsRaw: string;
  sourcesRaw: string;
  contentHtml: string;
  coverImageUrl?: string;
  turnstileToken?: string;
}): Promise<SubmitPostResult> {
  const dict = getDictionary("om");
  const session = await assertActionActiveUser();

  if (!canWritePosts(session.profile)) {
    return { ok: false, error: dict.rules.mustAcceptNotice };
  }

  const verified = await verifyTurnstileToken(input.turnstileToken);
  if (!verified) {
    return { ok: false, error: dict.security.turnstileFailed };
  }

  const parsed = publishPostSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? dict.common.errorTitle,
    };
  }

  const supabase = await createClient();
  if (!supabase) {
    return { ok: false, error: dict.auth.setupRequired };
  }

  const allowedByRateLimit = await consumeRateLimit(supabase, "post_submit");
  if (!allowedByRateLimit) {
    return { ok: false, error: dict.security.rateLimited };
  }

  const cleanHtml = sanitizePostHtml(parsed.data.contentHtml);
  if (cleanHtml.replace(/<[^>]*>/g, "").trim().length < 20) {
    return { ok: false, error: dict.editor.contentPlaceholder };
  }

  const cleanTitle = sanitizePlainText(parsed.data.title);
  const cleanExcerpt = sanitizePlainText(parsed.data.excerpt);
  const targetStatus = resolveTargetStatusOnSubmit(session.profile);
  const tags = parseCommaTags(sanitizePlainText(parsed.data.tagsRaw));
  const sources = parseSourcesLines(sanitizePlainText(parsed.data.sourcesRaw));
  const readingTime = estimateReadingTimeMinutes(cleanHtml);
  const coverUrl = parsed.data.coverImageUrl?.trim() || null;

  const db = createAdminClient() ?? supabase;

  if (parsed.data.id) {
    const { data: existing } = await db
      .from("posts")
      .select("id, slug, author_id, status")
      .eq("id", parsed.data.id)
      .maybeSingle();

    if (!existing || !canEditPost(session.profile, existing.author_id)) {
      return { ok: false, error: dict.common.errorTitle };
    }

    const allowed = canTransitionPostStatus({
      currentStatus: existing.status,
      nextStatus: targetStatus,
      actorRole: session.profile.role,
      isSuspended: session.profile.is_suspended,
      isAuthor: existing.author_id === session.userId,
      canDirectPublish: canPublishDirectly(session.profile),
    });

    if (!allowed) {
      return { ok: false, error: dict.common.errorTitle };
    }

    const { error } = await db
      .from("posts")
      .update({
        title: cleanTitle,
        excerpt: cleanExcerpt,
        category_slug: parsed.data.categorySlug,
        tags,
        sources,
        content_html: cleanHtml,
        cover_image_url: coverUrl,
        reading_time_minutes: readingTime,
        status: targetStatus,
      })
      .eq("id", existing.id);

    if (error) {
      return { ok: false, error: error.message };
    }

    revalidatePath("/my-posts");
    revalidatePath(`/posts/${existing.slug}`);
    revalidatePath(`/category/${parsed.data.categorySlug}`);
    revalidatePath("/");
    return { ok: true, postId: existing.id, slug: existing.slug, status: targetStatus };
  }

  const newSlug = generatePostSlug(cleanTitle);
  const { data: inserted, error } = await db
    .from("posts")
    .insert({
      author_id: session.userId,
      title: cleanTitle,
      slug: newSlug,
      excerpt: cleanExcerpt,
      category_slug: parsed.data.categorySlug,
      tags,
      sources,
      content_html: cleanHtml,
      cover_image_url: coverUrl,
      reading_time_minutes: readingTime,
      status: targetStatus,
    })
    .select("id, slug")
    .single();

  if (error || !inserted) {
    return { ok: false, error: error?.message ?? dict.common.errorTitle };
  }

  revalidatePath("/my-posts");
  revalidatePath(`/posts/${inserted.slug}`);
  revalidatePath(`/category/${parsed.data.categorySlug}`);
  revalidatePath("/");
  return { ok: true, postId: inserted.id, slug: inserted.slug, status: targetStatus };
}

export async function approvePostAction(postId: string): Promise<{ ok: boolean; error?: string }> {
  await assertActionModerator();
  const supabase = await createClient();
  if (!supabase) return { ok: false, error: "Supabase not configured" };

  const { error } = await supabase
    .from("posts")
    .update({ status: "published", rejection_reason: null })
    .eq("id", postId);

  if (error) return { ok: false, error: error.message };

  revalidatePath("/admin");
  revalidatePath("/my-posts");
  revalidatePath("/");
  return { ok: true };
}

export async function rejectPostAction(
  postId: string,
  reason: string
): Promise<{ ok: boolean; error?: string }> {
  await assertActionModerator();
  const parsed = moderationRejectSchema.safeParse({ postId, reason });
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid reason" };
  }

  const supabase = await createClient();
  if (!supabase) return { ok: false, error: "Supabase not configured" };

  const { error } = await supabase
    .from("posts")
    .update({
      status: "rejected",
      rejection_reason: parsed.data.reason,
    })
    .eq("id", parsed.data.postId);

  if (error) return { ok: false, error: error.message };

  revalidatePath("/admin");
  revalidatePath("/my-posts");
  return { ok: true };
}
