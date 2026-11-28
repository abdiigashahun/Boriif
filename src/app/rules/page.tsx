import { Suspense } from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { CheckCircle2, ShieldCheck } from "lucide-react";
import { getDictionary } from "@/i18n";
import { getCurrentSession } from "@/lib/auth/session";
import { canWritePosts } from "@/lib/auth/permissions";
import { AcceptRulesForm } from "@/components/rules/accept-rules-form";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

const dict = getDictionary("om");

export const metadata: Metadata = {
  title: dict.rules.title,
  description: dict.rules.subtitle,
};

async function RulesStatusContent({
  searchParams,
}: {
  searchParams: Promise<{ required?: string }>;
}) {
  const params = await searchParams;
  const session = await getCurrentSession();
  const showRequired = params.required === "1";

  return (
    <div className="space-y-6">
      {showRequired && !canWritePosts(session?.profile ?? null) && (
        <div
          role="status"
          className="rounded-lg border border-primary/40 bg-primary/10 px-4 py-3 text-sm font-medium text-foreground"
        >
          {dict.rules.mustAcceptNotice}
        </div>
      )}

      {!session ? (
        <Card>
          <CardContent className="flex flex-wrap items-center justify-between gap-4 p-6">
            <p className="text-sm text-muted-foreground">
              {dict.rules.mustAcceptNotice}
            </p>
            <Button asChild>
              <Link href="/auth/sign-in?next=/rules">{dict.nav.signIn}</Link>
            </Button>
          </CardContent>
        </Card>
      ) : session.profile?.is_suspended ? (
        <div
          role="alert"
          className="rounded-lg border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm text-destructive"
        >
          {dict.auth.suspendedNotice}
        </div>
      ) : canWritePosts(session.profile) ? (
        <Card>
          <CardContent className="flex flex-wrap items-center justify-between gap-4 p-6">
            <div className="flex items-center gap-2 text-sm font-medium">
              <CheckCircle2 className="size-5 text-accent-foreground" aria-hidden="true" />
              <span>{dict.rules.acceptedBadge}</span>
            </div>
            <Button asChild>
              <Link href="/write">{dict.nav.write}</Link>
            </Button>
          </CardContent>
        </Card>
      ) : (
        <AcceptRulesForm />
      )}
    </div>
  );
}

export default function RulesPage({
  searchParams,
}: {
  searchParams: Promise<{ required?: string }>;
}) {
  return (
    <main className="mx-auto w-full max-w-3xl flex-1 space-y-8 px-4 py-10">
      <header className="space-y-3">
        <Badge variant="secondary" className="inline-flex items-center gap-1.5">
          <ShieldCheck className="size-3.5" aria-hidden="true" />
          {dict.nav.rules}
        </Badge>
        <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
          {dict.rules.title}
        </h1>
        <p className="text-base leading-relaxed text-muted-foreground">
          {dict.rules.subtitle}
        </p>
      </header>

      <div className="grid gap-4">
        {dict.rules.sections.map((section) => (
          <Card key={section.title}>
            <CardHeader>
              <CardTitle className="text-lg">{section.title}</CardTitle>
            </CardHeader>
            <CardContent className="text-sm leading-relaxed text-muted-foreground">
              {section.body}
            </CardContent>
          </Card>
        ))}
      </div>

      <Suspense fallback={<div className="h-24 animate-pulse rounded-xl bg-muted" />}>
        <RulesStatusContent searchParams={searchParams} />
      </Suspense>
    </main>
  );
}
