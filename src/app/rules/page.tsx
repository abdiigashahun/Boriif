import { Suspense } from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { CheckCircle2, ShieldCheck } from "lucide-react";
import { getDictionary } from "@/i18n";
import { getCurrentSession } from "@/lib/auth/session";
import { AcceptRulesForm } from "@/components/rules/accept-rules-form";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

const dict = getDictionary("om");

export const metadata: Metadata = {
  title: dict.rules.title,
  description: dict.rules.subtitle,
};

async function RulesStatusContent() {
  const session = await getCurrentSession();
  const hasAccepted = Boolean(session?.profile?.accepted_rules_at);

  return (
    <div className="space-y-6">
      {!session ? (
        <Card>
          <CardContent className="flex flex-wrap items-center justify-between gap-4 p-6">
            <p className="text-sm text-muted-foreground">
              {dict.rules.subtitle}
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
      ) : hasAccepted ? (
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

export default function RulesPage() {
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
        <RulesStatusContent />
      </Suspense>
    </main>
  );
}
