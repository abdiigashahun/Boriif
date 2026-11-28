import { Suspense } from "react";
import type { Metadata } from "next";
import { getDictionary } from "@/i18n";
import { SignInForm } from "@/components/auth/auth-forms";

const dict = getDictionary("om");

export const metadata: Metadata = {
  title: dict.nav.signIn,
};

async function SignInContent({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; error?: string }>;
}) {
  const params = await searchParams;
  const nextPath =
    params.next && params.next.startsWith("/") && !params.next.startsWith("//")
      ? params.next
      : "/";

  return <SignInForm nextPath={nextPath} callbackError={params.error} />;
}

export default function SignInPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; error?: string }>;
}) {
  return (
    <main className="mx-auto flex w-full max-w-5xl flex-1 items-center justify-center px-4 py-12">
      <Suspense fallback={<div className="text-sm text-muted-foreground">{dict.common.loading}</div>}>
        <SignInContent searchParams={searchParams} />
      </Suspense>
    </main>
  );
}
