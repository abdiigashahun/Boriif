import { z } from "zod";

export const REPORT_REASONS = [
  "spam",
  "harassment",
  "misinformation",
  "hate_speech",
  "other",
] as const;

export const createReportSchema = z.object({
  targetType: z.enum(["post", "comment"]),
  targetId: z.string().uuid(),
  reason: z.enum(REPORT_REASONS),
  details: z.string().trim().max(500).default(""),
});

export type ReportReason = (typeof REPORT_REASONS)[number];
export type CreateReportInput = z.infer<typeof createReportSchema>;
