import { Suspense } from "react";
import type { Metadata } from "next";
import { connection } from "next/server";
import { notFound, redirect } from "next/navigation";
import { getDictionary } from "@/i18n";
import { requireWriterSession } from "@/lib/auth/guards";
import { canEditPost, canPublishDirectly } from "@/lib/auth/permissions";
import { getEditablePostById } from "@/lib/posts/queries";
import { PostEditorForm } from "@/components/editor/post-editor-form";

const dict = getDictionary("om");

export const metadata: Metadata = {
  title: dict.editor.editPost,
};

async function EditPostContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await connection();
  const session = await requireWriterSession();
  const { id } = await params;

  const post = await getEditablePostById(id);
  if (!post) {
    notFound();
  }

  if (!canEditPost(session.profile, post.author_id)) {
    redirect("/my-posts");
  }

  return (
    <PostEditorForm
      initialPost={post}
      canPublishDirectly={canPublishDirectly(session.profile)}
    />
  );
}

export default function EditPostPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-10">
      <Suspense fallback={<div className="text-sm text-muted-foreground">{dict.common.loading}</div>}>
        <EditPostContent params={params} />
      </Suspense>
    </main>
  );
}
