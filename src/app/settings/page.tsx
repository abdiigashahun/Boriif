import { Suspense } from "react";
import type { Metadata } from "next";
import { getDictionary } from "@/i18n";
import { requireSession } from "@/lib/auth/session";
import { ProfileSettingsForm } from "@/components/auth/profile-settings-form";

const dict = getDictionary("om");

export const metadata: Metadata = {
  title: dict.nav.profile,
};

async function SettingsContent() {
  const session = await requireSession("/auth/sign-in?next=/settings");

  if (!session.profile) {
    return (
      <div className="rounded-xl border border-border bg-card p-6 text-sm text-muted-foreground">
        {dict.auth.authErrorDefault}
      </div>
    );
  }

  return <ProfileSettingsForm profile={session.profile} email={session.email} />;
}

export default function SettingsPage() {
  return (
    <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-10">
      <Suspense fallback={<div className="text-sm text-muted-foreground">{dict.common.loading}</div>}>
        <SettingsContent />
      </Suspense>
    </main>
  );
}
