import { z } from "zod";
import { canModerate, canPublishDirectly } from "@/lib/auth/permissions";
import type { Profile, UserRole } from "@/lib/auth/session";
import type { PostStatus } from "@/lib/posts/queries";

export const moderationRejectSchema = z.object({
  postId: z.string().uuid(),
  reason: z.string().trim().min(5).max(500),
});

export function resolveTargetStatusOnSubmit(
  profile: Pick<Profile, "role" | "is_suspended" | "approved_posts_count">
): "pending" | "published" {
  return canPublishDirectly(profile) ? "published" : "pending";
}

export function canTransitionPostStatus(params: {
  currentStatus: PostStatus;
  nextStatus: PostStatus;
  actorRole: UserRole;
  isSuspended: boolean;
  isAuthor: boolean;
  canDirectPublish: boolean;
}): boolean {
  const {
    currentStatus,
    nextStatus,
    actorRole,
    isSuspended,
    isAuthor,
    canDirectPublish,
  } = params;

  if (isSuspended) return false;

  const isMod = canModerate({ role: actorRole, is_suspended: isSuspended });

  if (nextStatus === "draft") {
    return isMod || (isAuthor && currentStatus !== "pending");
  }

  if (nextStatus === "pending") {
    return (
      isAuthor &&
      (currentStatus === "draft" ||
        currentStatus === "rejected" ||
        currentStatus === "pending")
    );
  }

  if (nextStatus === "published") {
    if (isMod) return true;
    if (isAuthor && canDirectPublish) return true;
    if (isAuthor && currentStatus === "published") return true;
    return false;
  }

  if (nextStatus === "rejected") {
    return isMod && (currentStatus === "pending" || currentStatus === "published");
  }

  return false;
}
