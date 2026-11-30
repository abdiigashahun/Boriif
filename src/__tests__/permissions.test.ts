import { describe, expect, it } from "vitest";
import {
  DIRECT_PUBLISH_THRESHOLD,
  canCommentOrLike,
  canEditPost,
  canManageRoles,
  canModerate,
  canPublishDirectly,
  canWritePosts,
  hasMinimumRole,
} from "@/lib/auth/permissions";
import type { Profile } from "@/lib/auth/session";

function makeProfile(overrides: Partial<Profile> = {}): Profile {
  return {
    id: "user-1",
    username: "caalaa",
    full_name: "Caalaa Bultii",
    bio: "",
    avatar_url: null,
    role: "reader",
    approved_posts_count: 0,
    accepted_rules_at: null,
    is_suspended: false,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
    ...overrides,
  };
}

describe("role hierarchy and permissions", () => {
  it("orders roles strictly reader < writer < editor < admin", () => {
    expect(hasMinimumRole("reader", "writer")).toBe(false);
    expect(hasMinimumRole("writer", "writer")).toBe(true);
    expect(hasMinimumRole("editor", "writer")).toBe(true);
    expect(hasMinimumRole("editor", "admin")).toBe(false);
    expect(hasMinimumRole("admin", "admin")).toBe(true);
  });

  it("allows any active non-suspended user to write posts without requiring rules first", () => {
    expect(canWritePosts(null)).toBe(false);
    expect(canWritePosts(makeProfile({ role: "reader", accepted_rules_at: null }))).toBe(true);
    expect(canWritePosts(makeProfile({ role: "writer", accepted_rules_at: null }))).toBe(true);
    expect(canWritePosts(makeProfile({ role: "writer", accepted_rules_at: new Date().toISOString() }))).toBe(true);
    expect(
      canWritePosts(
        makeProfile({
          role: "writer",
          accepted_rules_at: new Date().toISOString(),
          is_suspended: true,
        })
      )
    ).toBe(false);
  });

  it("grants direct publishing to all active non-suspended users", () => {
    expect(
      canPublishDirectly(
        makeProfile({ role: "reader", approved_posts_count: 0 })
      )
    ).toBe(true);

    expect(
      canPublishDirectly(
        makeProfile({ role: "writer", approved_posts_count: DIRECT_PUBLISH_THRESHOLD })
      )
    ).toBe(true);

    expect(canPublishDirectly(makeProfile({ role: "editor", approved_posts_count: 0 }))).toBe(true);
    expect(canPublishDirectly(makeProfile({ role: "admin", approved_posts_count: 0 }))).toBe(true);
    expect(
      canPublishDirectly(
        makeProfile({
          role: "admin",
          approved_posts_count: 10,
          is_suspended: true,
        })
      )
    ).toBe(false);
  });

  it("restricts moderation to editors/admins and role management to admins", () => {
    expect(canModerate(makeProfile({ role: "reader" }))).toBe(false);
    expect(canModerate(makeProfile({ role: "writer" }))).toBe(false);
    expect(canModerate(makeProfile({ role: "editor" }))).toBe(true);
    expect(canModerate(makeProfile({ role: "admin" }))).toBe(true);

    expect(canManageRoles(makeProfile({ role: "editor" }))).toBe(false);
    expect(canManageRoles(makeProfile({ role: "admin" }))).toBe(true);
    expect(canManageRoles(makeProfile({ role: "admin", is_suspended: true }))).toBe(false);
  });

  it("enforces ownership on post edits and blocks suspended users from engaging", () => {
    const writer = makeProfile({ id: "author-1", role: "writer" });
    const otherWriter = makeProfile({ id: "author-2", role: "writer" });
    const editor = makeProfile({ id: "mod-1", role: "editor" });
    const suspended = makeProfile({ id: "author-1", role: "writer", is_suspended: true });

    expect(canEditPost(writer, "author-1")).toBe(true);
    expect(canEditPost(otherWriter, "author-1")).toBe(false);
    expect(canEditPost(editor, "author-1")).toBe(true);
    expect(canEditPost(suspended, "author-1")).toBe(false);

    expect(canCommentOrLike(writer)).toBe(true);
    expect(canCommentOrLike(suspended)).toBe(false);
    expect(canCommentOrLike(null)).toBe(false);
  });
});
