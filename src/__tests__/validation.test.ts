import { describe, expect, it } from "vitest";
import {
  profileUpdateSchema,
  signInSchema,
  signUpSchema,
} from "@/lib/auth/schemas";
import {
  draftPostSchema,
  parseCommaTags,
  parseSourcesLines,
  publishPostSchema,
} from "@/lib/posts/schemas";
import {
  createCommentSchema,
  toggleLikeSchema,
} from "@/lib/interactions/schemas";
import { createReportSchema } from "@/lib/reports/schemas";
import { sanitizePlainText, sanitizePostHtml } from "@/lib/security/sanitize";
import { checkSlidingWindowMemory } from "@/lib/security/rate-limit";
import {
  aiChatRequestSchema,
  supportMessageSchema,
} from "@/lib/support/schemas";
import {
  BORIIF_ASSISTANT_SYSTEM_PROMPT,
  buildFallbackAssistantReply,
  classifySupportQuestion,
} from "@/lib/support/knowledge";

const VALID_UUID = "550e8400-e29b-41d4-a716-446655440000";

describe("auth validation schemas", () => {
  it("accepts valid sign-in and sign-up payloads", () => {
    expect(
      signInSchema.safeParse({
        email: "caalaa@example.com",
        password: "Password123!",
      }).success
    ).toBe(true);

    expect(
      signUpSchema.safeParse({
        fullName: "Caalaa Bultii",
        username: "caalaa_bultii",
        email: "caalaa@example.com",
        password: "Password123!",
      }).success
    ).toBe(true);
  });

  it("rejects short passwords and invalid usernames", () => {
    expect(
      signUpSchema.safeParse({
        fullName: "Caalaa Bultii",
        username: "Bad Name!",
        email: "caalaa@example.com",
        password: "short",
      }).success
    ).toBe(false);

    expect(
      profileUpdateSchema.safeParse({
        fullName: "Caalaa Bultii",
        username: "ab",
        bio: "Bio",
      }).success
    ).toBe(false);
  });
});

describe("post validation schemas and parsers", () => {
  it("validates category slugs and rejects invalid categories", () => {
    expect(
      draftPostSchema.safeParse({
        title: "Mata duree",
        excerpt: "Cuunfaa",
        categorySlug: "saayinsii",
        contentHtml: "<p>Yaada</p>",
      }).success
    ).toBe(true);

    expect(
      draftPostSchema.safeParse({
        title: "Mata duree",
        excerpt: "Cuunfaa",
        categorySlug: "unknown-category",
        contentHtml: "<p>Yaada</p>",
      }).success
    ).toBe(false);
  });

  it("enforces strict lengths and safe cover URLs on publish", () => {
    expect(
      publishPostSchema.safeParse({
        title: "Abc",
        excerpt: "Short",
        categorySlug: "seenaa",
        contentHtml: "<p>Too short</p>",
      }).success
    ).toBe(false);

    expect(
      publishPostSchema.safeParse({
        title: "Seenaa Gadaa fi Bulchiinsa",
        excerpt: "Ibsa gabaabaa waa'ee sirna Gadaa fi dimokiraasii.",
        categorySlug: "seenaa",
        contentHtml:
          "<p>Kun barruu dheeraa guutuu waa'ee seenaa fi bulchiinsaati.</p>",
        coverImageUrl: "javascript:alert(1)",
      }).success
    ).toBe(false);

    expect(
      publishPostSchema.safeParse({
        title: "Seenaa Gadaa fi Bulchiinsa",
        excerpt: "Ibsa gabaabaa waa'ee sirna Gadaa fi dimokiraasii.",
        categorySlug: "seenaa",
        contentHtml:
          "<p>Kun barruu dheeraa guutuu waa'ee seenaa fi bulchiinsaati.</p>",
        coverImageUrl: "https://example.supabase.co/storage/v1/object/public/post-covers/a.png",
      }).success
    ).toBe(true);
  });

  it("parses and deduplicates tags and sources within limits", () => {
    expect(
      parseCommaTags("saayinsii, AI, ai, x, a, b, c, d, e, f, g")
    ).toEqual(["saayinsii", "ai", "aa".slice(0, 0)].filter(Boolean));
    expect(parseCommaTags("saayinsii, AI, ai, barnoota, seenaa, yaada, tala, dheeraa")).toHaveLength(6);
    expect(parseSourcesLines("Line 1\nLine 1\nhttps://example.com\nxy")).toEqual([
      "Line 1",
      "https://example.com",
    ]);
  });
});

describe("interaction and report schemas", () => {
  it("validates comment body length and UUIDs", () => {
    expect(toggleLikeSchema.safeParse({ postId: VALID_UUID }).success).toBe(true);
    expect(toggleLikeSchema.safeParse({ postId: "not-a-uuid" }).success).toBe(false);

    expect(
      createCommentSchema.safeParse({
        postId: VALID_UUID,
        body: "Yaada gaarii!",
      }).success
    ).toBe(true);

    expect(
      createCommentSchema.safeParse({
        postId: VALID_UUID,
        body: "A",
      }).success
    ).toBe(false);

    expect(
      createReportSchema.safeParse({
        targetType: "comment",
        targetId: VALID_UUID,
        reason: "spam",
        details: "Beeksisa hin barbaachisne.",
      }).success
    ).toBe(true);
  });
});

describe("HTML sanitization and rate limit window", () => {
  it("strips XSS vectors while keeping safe Tiptap formatting", () => {
    const dirty =
      '<h2>Mata duree</h2><p>Nagaa <script>alert(1)</script><img src="https://example.com/a.jpg" onerror="alert(2)" /><a href="javascript:evil()">bad</a><a href="https://boriif.example">good</a></p>';
    const clean = sanitizePostHtml(dirty);

    expect(clean).toContain("<h2>Mata duree</h2>");
    expect(clean).not.toContain("<script");
    expect(clean).not.toContain("onerror");
    expect(clean).not.toContain("javascript:");
    expect(clean).toContain('href="https://boriif.example"');
    expect(clean).toContain('rel="noopener noreferrer nofollow"');
  });

  it("strips all HTML tags from plain text inputs", () => {
    expect(sanitizePlainText("<b>Caalaa</b><script>x</script>")).toBe("Caalaa");
  });

  it("enforces sliding window rate limit", () => {
    const base = 1_000_000;
    let timestamps: number[] = [];
    for (let i = 0; i < 5; i++) {
      const res = checkSlidingWindowMemory(timestamps, base + i * 1000, 5, 60);
      expect(res.allowed).toBe(true);
      timestamps = res.nextTimestamps;
    }
    const blocked = checkSlidingWindowMemory(timestamps, base + 10_000, 5, 60);
    expect(blocked.allowed).toBe(false);

    const afterWindow = checkSlidingWindowMemory(timestamps, base + 70_000, 5, 60);
    expect(afterWindow.allowed).toBe(true);
  });
});

describe("support schemas and assistant fallback", () => {
  it("validates human support tickets and AI chat requests", () => {
    expect(
      supportMessageSchema.safeParse({
        senderName: "Caalaa Bultii",
        senderEmail: "caalaa@example.com",
        subject: "Gaaffii herregaa",
        message: "Maaloo gargaarsa naaf godhaa.",
      }).success
    ).toBe(true);

    expect(
      supportMessageSchema.safeParse({
        senderName: "A",
        senderEmail: "not-an-email",
        subject: "Hi",
        message: "No",
      }).success
    ).toBe(false);

    expect(
      aiChatRequestSchema.safeParse({
        messages: [{ role: "user", content: "Akkamittin barruu maxxansa?" }],
      }).success
    ).toBe(true);
  });

  it("answers Boriif questions accurately in fallback mode", () => {
    expect(buildFallbackAssistantReply("Akkamittin barruu maxxansa?")).toContain(
      "/write"
    );
    expect(buildFallbackAssistantReply("How do I write an article?")).toContain(
      "/write"
    );
    expect(buildFallbackAssistantReply("Ramaddiiwwan Boriif maal fa'i?")).toContain(
      "Saayinsii"
    );
    expect(BORIIF_ASSISTANT_SYSTEM_PROMPT).toContain(
      "only answer questions about the Boriif platform"
    );
  });

  it("distinguishes Boriif questions, greetings, and off-topic questions", () => {
    expect(classifySupportQuestion("Akkam")).toBe("greeting");
    expect(classifySupportQuestion("Hello!")).toBe("greeting");

    expect(classifySupportQuestion("Akkamittin barruu maxxansa?")).toBe(
      "boriif"
    );
    expect(classifySupportQuestion("Can I write about Python on Boriif?")).toBe(
      "boriif"
    );
    expect(classifySupportQuestion("How do I sign in with Google?")).toBe(
      "boriif"
    );
    expect(classifySupportQuestion("Akkamitti?", true)).toBe("boriif");

    expect(classifySupportQuestion("Write me a Python script")).toBe(
      "offtopic"
    );
    expect(classifySupportQuestion("What is the weather in Addis Ababa?")).toBe(
      "offtopic"
    );
    expect(classifySupportQuestion("2 + 2 meeqa?")).toBe("offtopic");
    expect(classifySupportQuestion("Seenaa Itoophiyaa naaf himi")).toBe(
      "offtopic"
    );
    expect(classifySupportQuestion("Tell me a joke", true)).toBe("offtopic");

    expect(buildFallbackAssistantReply("What is the weather today?")).toContain(
      "you have to ask only about Boriif"
    );
    expect(buildFallbackAssistantReply("2 + 2 meeqa?")).toContain(
      "waa'ee Boriif qofa gaafachuu qabda"
    );
  });
});
