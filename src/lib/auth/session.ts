import "server-only";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export type UserRole = "reader" | "writer" | "editor" | "admin";

export interface Profile {
  id: string;
  username: string;
  full_name: string;
  bio: string;
  avatar_url: string | null;
  role: UserRole;
  approved_posts_count: number;
  accepted_rules_at: string | null;
  is_suspended: boolean;
  created_at: string;
  updated_at: string;
}

export interface AuthSession {
  userId: string;
  email: string | null;
  profile: Profile | null;
}

export async function getCurrentSession(): Promise<AuthSession | null> {
  const supabase = await createClient();
  if (!supabase) {
    return null;
  }

  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) {
    return null;
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select(
      "id, username, full_name, bio, avatar_url, role, approved_posts_count, accepted_rules_at, is_suspended, created_at, updated_at"
    )
    .eq("id", user.id)
    .maybeSingle<Profile>();

  return {
    userId: user.id,
    email: user.email ?? null,
    profile: profile ?? null,
  };
}

export async function requireSession(redirectTo = "/auth/sign-in"): Promise<AuthSession> {
  const session = await getCurrentSession();
  if (!session) {
    redirect(redirectTo);
  }
  return session;
}
