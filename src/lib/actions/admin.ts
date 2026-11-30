"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { assertActionAdmin, assertActionModerator } from "@/lib/auth/guards";

const uuidSchema = z.string().uuid();
const roleSchema = z.enum(["reader", "writer", "editor", "admin"]);

export async function resolveReportAction(
  reportId: string,
  status: "resolved" | "dismissed"
): Promise<{ ok: boolean; error?: string }> {
  const session = await assertActionModerator();
  if (!uuidSchema.safeParse(reportId).success) {
    return { ok: false, error: "Invalid report id" };
  }

  const supabase = await createClient();
  if (!supabase) return { ok: false, error: "Supabase not configured" };

  const { error } = await supabase
    .from("reports")
    .update({ status, reviewed_by: session.userId })
    .eq("id", reportId);

  if (error) return { ok: false, error: error.message };
  revalidatePath("/admin");
  return { ok: true };
}

export async function toggleHidePostAction(
  postId: string,
  isHidden: boolean
): Promise<{ ok: boolean; error?: string }> {
  await assertActionModerator();
  if (!uuidSchema.safeParse(postId).success) {
    return { ok: false, error: "Invalid post id" };
  }

  const supabase = await createClient();
  if (!supabase) return { ok: false, error: "Supabase not configured" };

  const { error } = await supabase
    .from("posts")
    .update({ is_hidden: isHidden })
    .eq("id", postId);

  if (error) return { ok: false, error: error.message };
  revalidatePath("/admin");
  revalidatePath("/");
  return { ok: true };
}

export async function adminDeletePostAction(
  postId: string
): Promise<{ ok: boolean; error?: string }> {
  await assertActionModerator();
  if (!uuidSchema.safeParse(postId).success) {
    return { ok: false, error: "Invalid post id" };
  }

  const supabase = await createClient();
  if (!supabase) return { ok: false, error: "Supabase not configured" };

  const { error } = await supabase.from("posts").delete().eq("id", postId);
  if (error) return { ok: false, error: error.message };

  revalidatePath("/admin");
  revalidatePath("/");
  return { ok: true };
}

export async function adminDeleteCommentAction(
  commentId: string
): Promise<{ ok: boolean; error?: string }> {
  await assertActionModerator();
  if (!uuidSchema.safeParse(commentId).success) {
    return { ok: false, error: "Invalid comment id" };
  }

  const supabase = await createClient();
  if (!supabase) return { ok: false, error: "Supabase not configured" };

  const { error } = await supabase.from("comments").delete().eq("id", commentId);
  if (error) return { ok: false, error: error.message };

  revalidatePath("/admin");
  return { ok: true };
}

export async function changeUserRoleAction(
  userId: string,
  role: string
): Promise<{ ok: boolean; error?: string }> {
  const session = await assertActionAdmin();
  const parsedId = uuidSchema.safeParse(userId);
  const parsedRole = roleSchema.safeParse(role);

  if (!parsedId.success || !parsedRole.success) {
    return { ok: false, error: "Invalid user or role" };
  }

  if (parsedId.data === session.userId) {
    return { ok: false, error: "Cannot change your own role" };
  }

  const supabase = await createClient();
  if (!supabase) return { ok: false, error: "Supabase not configured" };

  const { error } = await supabase
    .from("profiles")
    .update({ role: parsedRole.data })
    .eq("id", parsedId.data);

  if (error) return { ok: false, error: error.message };
  revalidatePath("/admin");
  return { ok: true };
}

export async function toggleSuspendUserAction(
  userId: string,
  suspend: boolean
): Promise<{ ok: boolean; error?: string }> {
  const session = await assertActionAdmin();
  if (!uuidSchema.safeParse(userId).success) {
    return { ok: false, error: "Invalid user id" };
  }

  if (userId === session.userId) {
    return { ok: false, error: "Cannot suspend your own account" };
  }

  const supabase = await createClient();
  if (!supabase) return { ok: false, error: "Supabase not configured" };

  const { error } = await supabase
    .from("profiles")
    .update({ is_suspended: suspend })
    .eq("id", userId);

  if (error) return { ok: false, error: error.message };
  revalidatePath("/admin");
  return { ok: true };
}

export async function resolveSupportMessageAction(
  messageId: string,
  status: "open" | "resolved"
): Promise<{ ok: boolean; error?: string }> {
  const session = await assertActionModerator();
  if (!uuidSchema.safeParse(messageId).success) {
    return { ok: false, error: "Invalid support message id" };
  }

  const supabase = await createClient();
  if (!supabase) return { ok: false, error: "Supabase not configured" };

  const { error } = await supabase
    .from("support_messages")
    .update({ status, reviewed_by: session.userId })
    .eq("id", messageId);

  if (error) return { ok: false, error: error.message };
  revalidatePath("/admin");
  return { ok: true };
}

export async function deleteSupportMessageAction(
  messageId: string
): Promise<{ ok: boolean; error?: string }> {
  await assertActionModerator();
  if (!uuidSchema.safeParse(messageId).success) {
    return { ok: false, error: "Invalid support message id" };
  }

  const supabase = await createClient();
  if (!supabase) return { ok: false, error: "Supabase not configured" };

  const { error } = await supabase
    .from("support_messages")
    .delete()
    .eq("id", messageId);

  if (error) return { ok: false, error: error.message };
  revalidatePath("/admin");
  return { ok: true };
}
