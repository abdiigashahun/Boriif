"use client";

import { useActionState, useState } from "react";
import Link from "next/link";
import { getDictionary } from "@/i18n";
import {
  signInWithEmailAction,
  signUpWithEmailAction,
  type AuthActionState,
} from "@/lib/actions/auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { GoogleSignInButton } from "@/components/auth/google-sign-in-button";
import { TurnstileWidget } from "@/components/security/turnstile-widget";

const initialState: AuthActionState = { status: "idle" };

export function SignInForm({
  nextPath = "/",
  callbackError,
}: {
  nextPath?: string;
  callbackError?: string;
}) {
  const dict = getDictionary("om");
  const [state, formAction, isPending] = useActionState(
    signInWithEmailAction,
    initialState
  );

  return (
    <Card className="mx-auto w-full max-w-md">
      <CardHeader>
        <CardTitle className="text-2xl">{dict.auth.signInTitle}</CardTitle>
        <CardDescription>{dict.auth.signInSubtitle}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <GoogleSignInButton nextPath={nextPath} />

        <div className="relative flex items-center py-1">
          <span className="grow border-t border-border" />
          <span className="mx-3 text-xs text-muted-foreground">{dict.auth.orEmail}</span>
          <span className="grow border-t border-border" />
        </div>

        {(callbackError || state.status === "error") && (
          <div
            role="alert"
            className="rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive"
          >
            {state.message ?? dict.auth.authErrorDefault}
          </div>
        )}

        <form action={formAction} className="space-y-4">
          <input type="hidden" name="next" value={nextPath} />
          <div className="space-y-2">
            <Label htmlFor="signin-email">{dict.auth.emailLabel}</Label>
            <Input
              id="signin-email"
              name="email"
              type="email"
              required
              autoComplete="email"
              placeholder={dict.auth.emailPlaceholder}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="signin-password">{dict.auth.passwordLabel}</Label>
            <Input
              id="signin-password"
              name="password"
              type="password"
              required
              minLength={8}
              autoComplete="current-password"
              placeholder={dict.auth.passwordPlaceholder}
            />
          </div>

          <Button type="submit" className="w-full" disabled={isPending}>
            {isPending ? dict.common.loading : dict.auth.signInButton}
          </Button>
        </form>
      </CardContent>
      <CardFooter className="justify-center text-sm text-muted-foreground">
        <span>
          {dict.auth.noAccount}{" "}
          <Link href="/auth/sign-up" className="font-medium text-primary hover:underline">
            {dict.nav.signUp}
          </Link>
        </span>
      </CardFooter>
    </Card>
  );
}

export function SignUpForm() {
  const dict = getDictionary("om");
  const [turnstileToken, setTurnstileToken] = useState("");
  const [resetSignal, setResetSignal] = useState(0);
  const [state, formAction, isPending] = useActionState(
    async (prev: AuthActionState, fd: FormData) => {
      const nextState = await signUpWithEmailAction(prev, fd);
      if (nextState.status === "error") {
        setResetSignal((n) => n + 1);
      }
      return nextState;
    },
    initialState
  );

  if (state.status === "verify_email") {
    return (
      <Card className="mx-auto w-full max-w-md">
        <CardHeader>
          <CardTitle className="text-2xl">{dict.auth.checkEmailTitle}</CardTitle>
          <CardDescription>{state.message ?? dict.auth.checkEmailBody}</CardDescription>
        </CardHeader>
        <CardFooter>
          <Button asChild variant="outline" className="w-full">
            <Link href="/auth/sign-in">{dict.nav.signIn}</Link>
          </Button>
        </CardFooter>
      </Card>
    );
  }

  return (
    <Card className="mx-auto w-full max-w-md">
      <CardHeader>
        <CardTitle className="text-2xl">{dict.auth.signUpTitle}</CardTitle>
        <CardDescription>{dict.auth.signUpSubtitle}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <GoogleSignInButton />

        <div className="relative flex items-center py-1">
          <span className="grow border-t border-border" />
          <span className="mx-3 text-xs text-muted-foreground">{dict.auth.orEmail}</span>
          <span className="grow border-t border-border" />
        </div>

        {state.status === "error" && (
          <div
            role="alert"
            className="rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive"
          >
            {state.message ?? dict.auth.authErrorDefault}
          </div>
        )}

        <form action={formAction} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="signup-fullname">{dict.auth.fullNameLabel}</Label>
            <Input
              id="signup-fullname"
              name="fullName"
              required
              minLength={2}
              maxLength={80}
              autoComplete="name"
              placeholder={dict.auth.fullNamePlaceholder}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="signup-username">{dict.auth.usernameLabel}</Label>
            <Input
              id="signup-username"
              name="username"
              required
              minLength={3}
              maxLength={30}
              pattern="[a-z0-9_]{3,30}"
              autoComplete="username"
              placeholder={dict.auth.usernamePlaceholder}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="signup-email">{dict.auth.emailLabel}</Label>
            <Input
              id="signup-email"
              name="email"
              type="email"
              required
              autoComplete="email"
              placeholder={dict.auth.emailPlaceholder}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="signup-password">{dict.auth.passwordLabel}</Label>
            <Input
              id="signup-password"
              name="password"
              type="password"
              required
              minLength={8}
              autoComplete="new-password"
              placeholder={dict.auth.passwordPlaceholder}
            />
          </div>

          <TurnstileWidget
            onTokenChange={setTurnstileToken}
            resetSignal={resetSignal}
          />
          <input type="hidden" name="turnstileToken" value={turnstileToken} />

          <Button type="submit" className="w-full" disabled={isPending}>
            {isPending ? dict.common.loading : dict.auth.signUpButton}
          </Button>
        </form>
      </CardContent>
      <CardFooter className="justify-center text-sm text-muted-foreground">
        <span>
          {dict.auth.hasAccount}{" "}
          <Link href="/auth/sign-in" className="font-medium text-primary hover:underline">
            {dict.nav.signIn}
          </Link>
        </span>
      </CardFooter>
    </Card>
  );
}
