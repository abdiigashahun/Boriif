import { Suspense } from "react";
import type { Metadata } from "next";
import { getDictionary } from "@/i18n";
import { requireModeratorSession } from "@/lib/auth/guards";
import { canManageRoles } from "@/lib/auth/permissions";
import { getModerationData } from "@/lib/admin/queries";
import { ModerationDashboard } from "@/components/admin/moderation-dashboard";

const dict = getDictionary("om");

export const metadata: Metadata = {
  title: dict.admin.title,
};

async function AdminContent() {
  const session = await requireModeratorSession();
  const { pendingPosts, openReports, users, supportMessages } =
    await getModerationData();

  return (
    <ModerationDashboard
      pendingPosts={pendingPosts}
      openReports={openReports}
      users={users}
      supportMessages={supportMessages}
      currentUserId={session.userId}
      isAdmin={canManageRoles(session.profile)}
    />
  );
}

export default function AdminPage() {
  return (
    <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-10">
      <Suspense fallback={<div className="text-sm text-muted-foreground">{dict.common.loading}</div>}>
        <AdminContent />
      </Suspense>
    </main>
  );
}
