import { z } from "zod";
import { CATEGORY_SLUGS, type CategorySlug } from "@/i18n";

const categoryEnum = z.enum(CATEGORY_SLUGS as [CategorySlug, ...CategorySlug[]]);

export function parseCommaTags(raw: string): string[] {
  return Array.from(
    new Set(
      raw
        .split(",")
        .map((t) => t.trim().toLowerCase())
        .filter((t) => t.length >= 2 && t.length <= 30)
    )
  ).slice(0, 6);
}

export function parseSourcesLines(raw: string): string[] {
  return Array.from(
    new Set(
      raw
        .split("\n")
        .map((s) => s.trim())
        .filter((s) => s.length >= 3 && s.length <= 300)
    )
  ).slice(0, 10);
}

export const draftPostSchema = z.object({
  id: z.string().uuid().optional(),
  title: z.string().trim().max(140),
  excerpt: z.string().trim().max(320),
  categorySlug: categoryEnum,
  tagsRaw: z.string().max(240).default(""),
  sourcesRaw: z.string().max(3500).default(""),
  contentHtml: z.string().max(100_000),
  coverImageUrl: z
    .string()
    .trim()
    .max(500)
    .refine(
      (val) =>
        val === "" ||
        val.startsWith("https://") ||
        val.startsWith("/"),
      "Invalid cover image URL"
    )
    .optional(),
});

export const publishPostSchema = draftPostSchema.extend({
  title: z.string().trim().min(5).max(140),
  excerpt: z.string().trim().min(10).max(320),
  contentHtml: z.string().trim().min(30).max(100_000),
});

export type DraftPostInput = z.infer<typeof draftPostSchema>;
export type PublishPostInput = z.infer<typeof publishPostSchema>;
