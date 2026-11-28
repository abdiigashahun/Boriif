import { Suspense } from "react";
import type { Metadata } from "next";
import { getDictionary } from "@/i18n";
import { requireWriterSession } from "@/lib/auth/guards";
import { canPublishDirectly } from "@/lib/auth/permissions";
import { PostEditorForm } from "@/components/editor/post-editor-form";

const dict = getDictionary("om");

export const metadata: Metadata = {
  title: dict.editor.newPost,
};

async function WriteContent() {
  const session = await requireWriterSession();

  return (
    <PostEditorForm
      canPublishDirectly={canPublishDirectly(session.profile)}
    />
  );
}

export default function WritePage() {
  return (
    <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-10">
      <Suspense fallback={<div className="text-sm text-muted-foreground">{dict.common.loading}</div>}>
        <WriteContent />
      </Suspense>
    </main>
  );
}
