"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ImageUp, Send, Trash2 } from "lucide-react";
import { CATEGORY_SLUGS, getDictionary, type CategorySlug } from "@/i18n";
import {
  saveDraftAction,
  submitPostAction,
  deleteDraftAction,
} from "@/lib/actions/posts";
import type { PostRecord, PostStatus } from "@/lib/posts/queries";
import { TiptapEditor } from "@/components/editor/tiptap-editor";
import { TurnstileWidget } from "@/components/security/turnstile-widget";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

interface PostEditorFormProps {
  initialPost?: PostRecord | null;
  canPublishDirectly: boolean;
}

export function PostEditorForm({
  initialPost,
  canPublishDirectly,
}: PostEditorFormProps) {
  const dict = getDictionary("om");

  const [postId, setPostId] = useState<string | undefined>(initialPost?.id);
  const [title, setTitle] = useState(initialPost?.title ?? "");
  const [excerpt, setExcerpt] = useState(initialPost?.excerpt ?? "");
  const [categorySlug, setCategorySlug] = useState<CategorySlug>(
    initialPost?.category_slug ?? CATEGORY_SLUGS[0]
  );
  const [tagsRaw, setTagsRaw] = useState((initialPost?.tags ?? []).join(", "));
  const [sourcesRaw, setSourcesRaw] = useState((initialPost?.sources ?? []).join("\n"));
  const [contentHtml, setContentHtml] = useState(initialPost?.content_html ?? "<p></p>");
  const [coverImageUrl, setCoverImageUrl] = useState(initialPost?.cover_image_url ?? "");

  const [saveState, setSaveState] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const [status, setStatus] = useState<PostStatus>(initialPost?.status ?? "draft");
  const [submitting, setSubmitting] = useState(false);
  const [submitNotice, setSubmitNotice] = useState<string | null>(null);
  const [publishedSlug, setPublishedSlug] = useState<string | null>(
    initialPost?.status === "published" ? initialPost.slug : null
  );
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [uploadingCover, setUploadingCover] = useState(false);
  const [turnstileToken, setTurnstileToken] = useState("");
  const [resetSignal, setResetSignal] = useState(0);

  const isDirtyRef = useRef(false);
  const savingRef = useRef(false);

  const performSaveDraft = useCallback(async () => {
    if (savingRef.current) return;
    if (!title.trim() && contentHtml.replace(/<[^>]*>/g, "").trim().length === 0) {
      return;
    }

    savingRef.current = true;
    setSaveState("saving");
    setErrorMsg(null);

    const result = await saveDraftAction({
      id: postId,
      title,
      excerpt,
      categorySlug,
      tagsRaw,
      sourcesRaw,
      contentHtml,
      coverImageUrl,
    });

    savingRef.current = false;

    if (!result.ok) {
      setSaveState("error");
      setErrorMsg(result.error ?? dict.common.errorTitle);
      return;
    }

    isDirtyRef.current = false;
    setSaveState("saved");

    if (result.postId && !postId) {
      setPostId(result.postId);
      window.history.replaceState(null, "", `/write/${result.postId}`);
    }
  }, [
    postId,
    title,
    excerpt,
    categorySlug,
    tagsRaw,
    sourcesRaw,
    contentHtml,
    coverImageUrl,
    dict.common.errorTitle,
  ]);

  useEffect(() => {
    if (!isDirtyRef.current) return;
    const timer = setTimeout(() => {
      void performSaveDraft();
    }, 2500);
    return () => clearTimeout(timer);
  }, [
    title,
    excerpt,
    categorySlug,
    tagsRaw,
    sourcesRaw,
    contentHtml,
    coverImageUrl,
    performSaveDraft,
  ]);

  function markDirty() {
    isDirtyRef.current = true;
    if (saveState === "saved") {
      setSaveState("idle");
    }
  }

  async function handleCoverUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadingCover(true);
    setErrorMsg(null);

    try {
      const formData = new FormData();
      formData.append("file", file);

      const res = await fetch("/api/upload/cover", {
        method: "POST",
        body: formData,
      });

      const payload = (await res.json()) as { url?: string; error?: string };
      if (!res.ok || !payload.url) {
        setErrorMsg(payload.error ?? dict.common.errorTitle);
        return;
      }

      setCoverImageUrl(payload.url);
      markDirty();
    } catch {
      setErrorMsg(dict.common.errorTitle);
    } finally {
      setUploadingCover(false);
    }
  }

  async function handleSubmitPost() {
    setSubmitting(true);
    setErrorMsg(null);
    setSubmitNotice(null);

    const result = await submitPostAction({
      id: postId,
      title,
      excerpt,
      categorySlug,
      tagsRaw,
      sourcesRaw,
      contentHtml,
      coverImageUrl,
      turnstileToken,
    });

    setSubmitting(false);
    setResetSignal((n) => n + 1);

    if (!result.ok || !result.status) {
      setErrorMsg(result.error ?? dict.common.errorTitle);
      return;
    }

    isDirtyRef.current = false;
    setStatus(result.status);
    setSaveState("saved");
    if (result.postId && !postId) {
      setPostId(result.postId);
      window.history.replaceState(null, "", `/write/${result.postId}`);
    }
    if (result.slug && result.status === "published") {
      setPublishedSlug(result.slug);
    }
    setSubmitNotice(
      result.status === "published"
        ? dict.editor.publishedMsg
        : dict.editor.submittedForReviewMsg
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
            {postId ? dict.editor.editPost : dict.editor.newPost}
          </h1>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <Badge variant={canPublishDirectly ? "success" : "secondary"}>
              {canPublishDirectly
                ? dict.editor.directPublishBadge
                : dict.editor.reviewRequiredBadge}
            </Badge>
            <Badge variant="outline">{dict.status[status]}</Badge>
          </div>
        </div>

        <div className="text-xs text-muted-foreground" aria-live="polite">
          {saveState === "saving" && dict.editor.autosaving}
          {saveState === "saved" && dict.editor.autosaved}
        </div>
      </div>

      {initialPost?.status === "rejected" && initialPost.rejection_reason && (
        <div
          role="alert"
          className="rounded-lg border border-destructive/40 bg-destructive/10 p-4 text-sm"
        >
          <p className="font-semibold text-destructive">
            {dict.editor.rejectedReasonTitle}:
          </p>
          <p className="mt-1 text-foreground">{initialPost.rejection_reason}</p>
        </div>
      )}

      {errorMsg && (
        <div
          role="alert"
          className="rounded-md border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm text-destructive"
        >
          {errorMsg}
        </div>
      )}

      {submitNotice && (
        <div
          role="status"
          className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-accent-foreground/20 bg-accent px-4 py-3 text-sm text-accent-foreground"
        >
          <span>{submitNotice}</span>
          <div className="flex items-center gap-4">
            {publishedSlug && (
              <Link href={`/posts/${publishedSlug}`} className="font-semibold underline">
                {dict.post.viewPublished}
              </Link>
            )}
            <Link href="/my-posts" className="font-semibold underline">
              {dict.nav.myPosts}
            </Link>
          </div>
        </div>
      )}

      <div className="grid gap-5">
        <div className="space-y-2">
          <Label htmlFor="post-title">{dict.editor.titleLabel}</Label>
          <Input
            id="post-title"
            value={title}
            maxLength={140}
            placeholder={dict.editor.titlePlaceholder}
            onChange={(e) => {
              setTitle(e.target.value);
              markDirty();
            }}
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="post-excerpt">{dict.editor.excerptLabel}</Label>
          <Textarea
            id="post-excerpt"
            value={excerpt}
            maxLength={320}
            rows={2}
            placeholder={dict.editor.excerptPlaceholder}
            onChange={(e) => {
              setExcerpt(e.target.value);
              markDirty();
            }}
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="post-category">{dict.editor.categoryLabel}</Label>
            <select
              id="post-category"
              value={categorySlug}
              onChange={(e) => {
                setCategorySlug(e.target.value as CategorySlug);
                markDirty();
              }}
              className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              {CATEGORY_SLUGS.map((slug) => (
                <option key={slug} value={slug}>
                  {dict.categories[slug].name}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="post-tags">{dict.editor.tagsLabel}</Label>
            <Input
              id="post-tags"
              value={tagsRaw}
              maxLength={240}
              placeholder={dict.editor.tagsPlaceholder}
              onChange={(e) => {
                setTagsRaw(e.target.value);
                markDirty();
              }}
            />
          </div>
        </div>

        <div className="space-y-2">
          <Label htmlFor="post-cover">{dict.editor.coverImageLabel}</Label>
          <div className="flex flex-wrap items-center gap-3">
            <label
              htmlFor="post-cover"
              className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-md border border-border bg-background px-4 text-sm font-medium hover:bg-secondary"
            >
              <ImageUp className="size-4" />
              {uploadingCover ? dict.editor.uploadingCover : dict.editor.uploadCover}
            </label>
            <input
              id="post-cover"
              type="file"
              accept="image/png,image/jpeg,image/webp"
              className="sr-only"
              onChange={handleCoverUpload}
              disabled={uploadingCover}
            />
            <span className="text-xs text-muted-foreground">
              {dict.editor.coverImageHint}
            </span>
            {coverImageUrl && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => {
                  setCoverImageUrl("");
                  markDirty();
                }}
              >
                {dict.editor.removeCover}
              </Button>
            )}
          </div>
          {coverImageUrl && (
            <div className="mt-3 overflow-hidden rounded-lg border border-border">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={coverImageUrl}
                alt={title || dict.editor.coverImageLabel}
                className="max-h-64 w-full object-cover"
              />
            </div>
          )}
        </div>

        <div className="space-y-2">
          <Label>{dict.editor.contentLabel}</Label>
          <TiptapEditor
            initialContent={contentHtml}
            onChange={(html) => {
              setContentHtml(html);
              markDirty();
            }}
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="post-sources">{dict.editor.sourcesLabel}</Label>
          <Textarea
            id="post-sources"
            value={sourcesRaw}
            rows={3}
            maxLength={3500}
            placeholder={dict.editor.sourcesPlaceholder}
            onChange={(e) => {
              setSourcesRaw(e.target.value);
              markDirty();
            }}
          />
        </div>
      </div>

      <TurnstileWidget
        onTokenChange={setTurnstileToken}
        resetSignal={resetSignal}
      />

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
        <div className="flex flex-wrap items-center gap-3">
          <Button
            type="button"
            variant="outline"
            onClick={() => void performSaveDraft()}
            disabled={saveState === "saving" || submitting}
          >
            {dict.editor.saveDraft}
          </Button>
          <Button
            type="button"
            onClick={() => void handleSubmitPost()}
            disabled={saveState === "saving" || submitting}
          >
            <Send className="size-4" />
            {submitting
              ? dict.common.loading
              : canPublishDirectly
                ? dict.editor.publishNow
                : dict.editor.submitForReview}
          </Button>
        </div>

        {postId && (status === "draft" || status === "rejected") && (
          <form
            action={async () => {
              await deleteDraftAction(postId);
            }}
          >
            <Button type="submit" variant="ghost" className="text-destructive">
              <Trash2 className="size-4" />
              {dict.editor.deleteDraft}
            </Button>
          </form>
        )}
      </div>
    </div>
  );
}
