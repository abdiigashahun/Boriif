import "server-only";
import { redirect } from "next/navigation";
import {
  getCurrentSession,
  requireSession,
  type AuthSession,
  type Profile,
} from "@/lib/auth/session";
import {
  canCommentOrLike,
  canManageRoles,
  canModerate,
  canWritePosts,
} from "@/lib/auth/permissions";

export interface ActiveSession extends AuthSession {
  profile: Profile;
}

export async function requireActiveSession(
  redirectTo = "/auth/sign-in"
): Promise<ActiveSession> {
  const session = await requireSession(redirectTo);
  if (!session.profile) {
    redirect("/settings");
  }
  if (session.profile.is_suspended) {
    redirect("/settings?suspended=1");
  }
  return {
    ...session,
    profile: session.profile,
  };
}

export async function requireWriterSession(): Promise<ActiveSession> {
  const session = await requireActiveSession("/auth/sign-in?next=/write");
  if (!canWritePosts(session.profile)) {
    redirect("/rules?required=1");
  }
  return session;
}

export async function requireModeratorSession(): Promise<ActiveSession> {
  const session = await requireActiveSession("/auth/sign-in?next=/admin");
  if (!canModerate(session.profile)) {
    redirect("/");
  }
  return session;
}

export async function assertActionModerator(): Promise<ActiveSession> {
  const session = await getCurrentSession();
  if (!session || !session.profile || !canModerate(session.profile)) {
    throw new Error("Unauthorized: moderator role required");
  }
  return { ...session, profile: session.profile };
}

export async function assertActionAdmin(): Promise<ActiveSession> {
  const session = await getCurrentSession();
  if (!session || !session.profile || !canManageRoles(session.profile)) {
    throw new Error("Unauthorized: admin role required");
  }
  return { ...session, profile: session.profile };
}

export async function assertActionActiveUser(): Promise<ActiveSession> {
  const session = await getCurrentSession();
  if (!session || !session.profile || !canCommentOrLike(session.profile)) {
    throw new Error("Unauthorized or suspended account");
  }
  return { ...session, profile: session.profile };
}
