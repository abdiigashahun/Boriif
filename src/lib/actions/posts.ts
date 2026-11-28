"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { assertActionActiveUser } from "@/lib/auth/guards";
import { canEditPost, canWritePosts } from "@/lib/auth/permissions";
import {
  draftPostSchema,
  parseCommaTags,
  parseSourcesLines,
} from "@/lib/posts/schemas";
import { sanitizePostHtml } from "@/lib/security/sanitize";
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

  const cleanHtml = sanitizePostHtml(parsed.data.contentHtml);
  const cleanTitle = parsed.data.title || dict.editor.newPost;
  const tags = parseCommaTags(parsed.data.tagsRaw);
  const sources = parseSourcesLines(parsed.data.sourcesRaw);
  const readingTime = estimateReadingTimeMinutes(cleanHtml);
  const coverUrl = parsed.data.coverImageUrl?.trim() || null;

  if (parsed.data.id) {
    const { data: existing } = await supabase
      .from("posts")
      .select("id, author_id, status")
      .eq("id", parsed.data.id)
      .maybeSingle();

    if (!existing || !canEditPost(session.profile, existing.author_id)) {
      return { ok: false, error: dict.common.errorTitle };
    }

    const nextStatus = existing.status === "rejected" ? "draft" : existing.status;

    const { error } = await supabase
      .from("posts")
      .update({
        title: cleanTitle,
        excerpt: parsed.data.excerpt,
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

  const { data: inserted, error } = await supabase
    .from("posts")
    .insert({
      author_id: session.userId,
      title: cleanTitle,
      slug: generatePostSlug(cleanTitle),
      excerpt: parsed.data.excerpt,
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

  const { data: existing } = await supabase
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

  await supabase.from("posts").delete().eq("id", postId);
  revalidatePath("/my-posts");
  redirect("/my-posts");
}
