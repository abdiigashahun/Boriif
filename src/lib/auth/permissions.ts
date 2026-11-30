import type { Profile, UserRole } from "@/lib/auth/session";

export const DIRECT_PUBLISH_THRESHOLD = 0;

const ROLE_WEIGHT: Record<UserRole, number> = {
  reader: 0,
  writer: 1,
  editor: 2,
  admin: 3,
};

export function hasMinimumRole(role: UserRole, minimum: UserRole): boolean {
  return ROLE_WEIGHT[role] >= ROLE_WEIGHT[minimum];
}

export function canCommentOrLike(profile: Pick<Profile, "is_suspended"> | null): boolean {
  if (!profile) return false;
  return !profile.is_suspended;
}

export function canWritePosts(
  profile: Pick<Profile, "is_suspended"> & Partial<Pick<Profile, "role" | "accepted_rules_at">> | null
): boolean {
  if (!profile || profile.is_suspended) return false;
  return true;
}

export function canPublishDirectly(
  profile: Pick<Profile, "is_suspended"> & Partial<Pick<Profile, "role" | "approved_posts_count">> | null
): boolean {
  if (!profile || profile.is_suspended) return false;
  return true;
}

export function canModerate(
  profile: Pick<Profile, "role" | "is_suspended"> | null
): boolean {
  if (!profile || profile.is_suspended) return false;
  return hasMinimumRole(profile.role, "editor");
}

export function canManageRoles(
  profile: Pick<Profile, "role" | "is_suspended"> | null
): boolean {
  if (!profile || profile.is_suspended) return false;
  return profile.role === "admin";
}

export function canEditPost(
  profile: Pick<Profile, "id" | "role" | "is_suspended"> | null,
  authorId: string
): boolean {
  if (!profile || profile.is_suspended) return false;
  return profile.id === authorId || canModerate(profile);
}
