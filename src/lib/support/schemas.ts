import { z } from "zod";

export const supportMessageSchema = z.object({
  senderName: z.string().trim().min(2).max(80),
  senderEmail: z.string().trim().email().max(254),
  subject: z.string().trim().min(3).max(140),
  message: z.string().trim().min(5).max(2000),
});

export const aiChatMessageSchema = z.object({
  role: z.enum(["user", "assistant"]),
  content: z.string().trim().min(1).max(1000),
});

export const aiChatRequestSchema = z.object({
  messages: z.array(aiChatMessageSchema).min(1).max(12),
});

export type SupportMessageInput = z.infer<typeof supportMessageSchema>;
export type AiChatMessage = z.infer<typeof aiChatMessageSchema>;
