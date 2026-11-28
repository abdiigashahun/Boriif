import { z } from "zod";

export const toggleLikeSchema = z.object({
  postId: z.string().uuid(),
});

export const createCommentSchema = z.object({
  postId: z.string().uuid(),
  parentId: z.string().uuid().nullable().optional(),
  body: z.string().trim().min(2).max(1500),
});

export const deleteCommentSchema = z.object({
  commentId: z.string().uuid(),
});
