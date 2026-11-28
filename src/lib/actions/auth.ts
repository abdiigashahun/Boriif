"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getSiteUrl } from "@/lib/env";
import { getDictionary } from "@/i18n";
import { sanitizePlainText } from "@/lib/security/sanitize";
import { verifyTurnstileToken } from "@/lib/security/turnstile";
import {
  profileUpdateSchema,
  signInSchema,
  signUpSchema,
} from "@/lib/auth/schemas";

export interface AuthActionState {
  status: "idle" | "error" | "success" | "verify_email";
  message?: string;
}

function safeRedirectTarget(rawNext: FormDataEntryValue | null): string {
  if (typeof rawNext !== "string" || !rawNext.startsWith("/") || rawNext.startsWith("//")) {
    return "/";
  }
  return rawNext;
}

export async function signInWithEmailAction(
  _prevState: AuthActionState,
  formData: FormData
): Promise<AuthActionState> {
  const dict = getDictionary("om");
  const parsed = signInSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });

  if (!parsed.success) {
    return { status: "error", message: dict.auth.invalidCredentials };
  }

  const supabase = await createClient();
  if (!supabase) {
    return { status: "error", message: dict.auth.setupRequired };
  }

  const { error } = await supabase.auth.signInWithPassword({
    email: parsed.data.email,
    password: parsed.data.password,
  });

  if (error) {
    const msg = error.message.toLowerCase();
    if (msg.includes("email not confirmed")) {
      return { status: "error", message: dict.auth.verifyEmailFirst };
    }
    if (msg.includes("invalid login credentials")) {
      return { status: "error", message: dict.auth.invalidCredentials };
    }
    return { status: "error", message: dict.auth.authErrorDefault };
  }

  const nextPath = safeRedirectTarget(formData.get("next"));
  revalidatePath("/", "layout");
  redirect(nextPath);
}

export async function signUpWithEmailAction(
  _prevState: AuthActionState,
  formData: FormData
): Promise<AuthActionState> {
  const dict = getDictionary("om");
  const parsed = signUpSchema.safeParse({
    fullName: formData.get("fullName"),
    username: formData.get("username"),
    email: formData.get("email"),
    password: formData.get("password"),
  });

  if (!parsed.success) {
    return {
      status: "error",
      message: parsed.error.issues[0]?.message ?? dict.auth.authErrorDefault,
    };
  }

  const turnstileToken = formData.get("turnstileToken");
  const verified = await verifyTurnstileToken(
    typeof turnstileToken === "string" ? turnstileToken : null
  );
  if (!verified) {
    return { status: "error", message: dict.security.turnstileFailed };
  }

  const supabase = await createClient();
  if (!supabase) {
    return { status: "error", message: dict.auth.setupRequired };
  }

  const cleanFullName = sanitizePlainText(parsed.data.fullName);

  const { data, error } = await supabase.auth.signUp({
    email: parsed.data.email,
    password: parsed.data.password,
    options: {
      emailRedirectTo: `${getSiteUrl()}/auth/callback`,
      data: {
        full_name: cleanFullName,
        username: parsed.data.username,
      },
    },
  });

  if (error) {
    return { status: "error", message: error.message || dict.auth.authErrorDefault };
  }

  if (data.session) {
    revalidatePath("/", "layout");
    redirect("/");
  }

  return {
    status: "verify_email",
    message: dict.auth.checkEmailBody,
  };
}

export async function signOutAction(): Promise<void> {
  const supabase = await createClient();
  if (supabase) {
    await supabase.auth.signOut();
  }
  revalidatePath("/", "layout");
  redirect("/");
}

export async function updateProfileAction(
  _prevState: AuthActionState,
  formData: FormData
): Promise<AuthActionState> {
  const dict = getDictionary("om");
  const parsed = profileUpdateSchema.safeParse({
    fullName: formData.get("fullName"),
    username: formData.get("username"),
    bio: formData.get("bio") ?? "",
  });

  if (!parsed.success) {
    return {
      status: "error",
      message: parsed.error.issues[0]?.message ?? dict.auth.authErrorDefault,
    };
  }

  const supabase = await createClient();
  if (!supabase) {
    return { status: "error", message: dict.auth.setupRequired };
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/auth/sign-in");
  }

  const { data: currentProfile } = await supabase
    .from("profiles")
    .select("is_suspended")
    .eq("id", user.id)
    .maybeSingle();

  if (currentProfile?.is_suspended) {
    return { status: "error", message: dict.auth.suspendedNotice };
  }

  const { error } = await supabase
    .from("profiles")
    .update({
      full_name: sanitizePlainText(parsed.data.fullName),
      username: parsed.data.username,
      bio: sanitizePlainText(parsed.data.bio),
    })
    .eq("id", user.id);

  if (error) {
    return { status: "error", message: error.message || dict.auth.authErrorDefault };
  }

  revalidatePath("/settings");
  revalidatePath("/", "layout");
  return { status: "success", message: dict.auth.profileUpdated };
}
