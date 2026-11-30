import { describe, expect, it } from "vitest";
import {
  canTransitionPostStatus,
  moderationRejectSchema,
  resolveTargetStatusOnSubmit,
} from "@/lib/posts/workflow";
import { DIRECT_PUBLISH_THRESHOLD } from "@/lib/auth/permissions";

describe("publishing workflow", () => {
  it("routes active non-suspended users directly to published and suspended users to pending", () => {
    expect(
      resolveTargetStatusOnSubmit({
        role: "reader",
        is_suspended: false,
        approved_posts_count: 0,
      })
    ).toBe("published");

    expect(
      resolveTargetStatusOnSubmit({
        role: "reader",
        is_suspended: true,
        approved_posts_count: 0,
      })
    ).toBe("pending");

    expect(
      resolveTargetStatusOnSubmit({
        role: "writer",
        is_suspended: false,
        approved_posts_count: DIRECT_PUBLISH_THRESHOLD,
      })
    ).toBe("published");

    expect(
      resolveTargetStatusOnSubmit({
        role: "editor",
        is_suspended: false,
        approved_posts_count: 0,
      })
    ).toBe("published");
  });

  it("prevents new writers from skipping pending review", () => {
    expect(
      canTransitionPostStatus({
        currentStatus: "draft",
        nextStatus: "published",
        actorRole: "writer",
        isSuspended: false,
        isAuthor: true,
        canDirectPublish: false,
      })
    ).toBe(false);

    expect(
      canTransitionPostStatus({
        currentStatus: "pending",
        nextStatus: "published",
        actorRole: "writer",
        isSuspended: false,
        isAuthor: true,
        canDirectPublish: false,
      })
    ).toBe(false);

    expect(
      canTransitionPostStatus({
        currentStatus: "draft",
        nextStatus: "pending",
        actorRole: "writer",
        isSuspended: false,
        isAuthor: true,
        canDirectPublish: false,
      })
    ).toBe(true);
  });

  it("allows editors and admins to approve or reject pending posts", () => {
    expect(
      canTransitionPostStatus({
        currentStatus: "pending",
        nextStatus: "published",
        actorRole: "editor",
        isSuspended: false,
        isAuthor: false,
        canDirectPublish: true,
      })
    ).toBe(true);

    expect(
      canTransitionPostStatus({
        currentStatus: "pending",
        nextStatus: "rejected",
        actorRole: "admin",
        isSuspended: false,
        isAuthor: false,
        canDirectPublish: true,
      })
    ).toBe(true);

    expect(
      canTransitionPostStatus({
        currentStatus: "pending",
        nextStatus: "rejected",
        actorRole: "writer",
        isSuspended: false,
        isAuthor: true,
        canDirectPublish: true,
      })
    ).toBe(false);
  });

  it("allows writers to resubmit rejected posts for review", () => {
    expect(
      canTransitionPostStatus({
        currentStatus: "rejected",
        nextStatus: "pending",
        actorRole: "writer",
        isSuspended: false,
        isAuthor: true,
        canDirectPublish: false,
      })
    ).toBe(true);
  });

  it("blocks all status transitions for suspended users", () => {
    expect(
      canTransitionPostStatus({
        currentStatus: "draft",
        nextStatus: "pending",
        actorRole: "writer",
        isSuspended: true,
        isAuthor: true,
        canDirectPublish: false,
      })
    ).toBe(false);
  });

  it("requires a meaningful reason when rejecting a post", () => {
    const validId = "550e8400-e29b-41d4-a716-446655440000";
    expect(
      moderationRejectSchema.safeParse({ postId: validId, reason: "no" }).success
    ).toBe(false);
    expect(
      moderationRejectSchema.safeParse({
        postId: validId,
        reason: "Madda amanamaa itti dabali maaloo.",
      }).success
    ).toBe(true);
  });
});
