"use client";

import { useActionState } from "react";
import { getDictionary } from "@/i18n";
import { updateProfileAction, type AuthActionState } from "@/lib/actions/auth";
import type { Profile } from "@/lib/auth/session";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

const initialState: AuthActionState = { status: "idle" };

export function ProfileSettingsForm({
  profile,
  email,
}: {
  profile: Profile;
  email: string | null;
}) {
  const dict = getDictionary("om");
  const [state, formAction, isPending] = useActionState(
    updateProfileAction,
    initialState
  );

  return (
    <Card className="mx-auto w-full max-w-2xl">
      <CardHeader>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <CardTitle className="text-2xl">{dict.nav.profile}</CardTitle>
            {email && <CardDescription>{email}</CardDescription>}
          </div>
          <Badge variant="secondary">{dict.roles[profile.role]}</Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {profile.is_suspended && (
          <div
            role="alert"
            className="rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive"
          >
            {dict.auth.suspendedNotice}
          </div>
        )}

        {state.status === "error" && (
          <div
            role="alert"
            className="rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive"
          >
            {state.message}
          </div>
        )}

        {state.status === "success" && (
          <div
            role="status"
            className="rounded-md border border-accent-foreground/20 bg-accent px-3 py-2 text-sm text-accent-foreground"
          >
            {state.message}
          </div>
        )}

        <form action={formAction} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="profile-fullname">{dict.auth.fullNameLabel}</Label>
            <Input
              id="profile-fullname"
              name="fullName"
              required
              minLength={2}
              maxLength={80}
              defaultValue={profile.full_name}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="profile-username">{dict.auth.usernameLabel}</Label>
            <Input
              id="profile-username"
              name="username"
              required
              minLength={3}
              maxLength={30}
              pattern="[a-z0-9_]{3,30}"
              defaultValue={profile.username}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="profile-bio">{dict.auth.bioLabel}</Label>
            <Textarea
              id="profile-bio"
              name="bio"
              maxLength={400}
              defaultValue={profile.bio}
              rows={4}
            />
          </div>

          <Button type="submit" disabled={isPending}>
            {isPending ? dict.common.loading : dict.common.save}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
