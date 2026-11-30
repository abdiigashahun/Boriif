"use server";

import { revalidatePath } from "next/cache";
import { createAdminClient } from "@/lib/supabase/admin";
import { getCurrentSession } from "@/lib/auth/session";
import { supportMessageSchema } from "@/lib/support/schemas";
import { sendSupportNotificationEmail } from "@/lib/support/email";
import { sanitizePlainText } from "@/lib/security/sanitize";
import { getDictionary } from "@/i18n";

export interface SupportActionResult {
  ok: boolean;
  emailSent?: boolean;
  error?: string;
}

export async function submitSupportMessageAction(input: {
  senderName: string;
  senderEmail: string;
  subject: string;
  message: string;
}): Promise<SupportActionResult> {
  const dict = getDictionary("om");

  const parsed = supportMessageSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? dict.common.errorTitle,
    };
  }

  const admin = createAdminClient();
  if (!admin) {
    return { ok: false, error: dict.auth.setupRequired };
  }

  const session = await getCurrentSession();
  const cleanName = sanitizePlainText(parsed.data.senderName);
  const cleanEmail = sanitizePlainText(parsed.data.senderEmail);
  const cleanSubject = sanitizePlainText(parsed.data.subject);
  const cleanMessage = sanitizePlainText(parsed.data.message);

  if (cleanName.length < 2 || cleanSubject.length < 3 || cleanMessage.length < 5) {
    return { ok: false, error: dict.common.errorTitle };
  }

  // Basic spam throttling per email address: max 5 tickets per 15 mins
  const fifteenMinsAgo = new Date(Date.now() - 15 * 60 * 1000).toISOString();
  const { count: recentCount } = await admin
    .from("support_messages")
    .select("*", { count: "exact", head: true })
    .eq("sender_email", cleanEmail)
    .gte("created_at", fifteenMinsAgo);

  if ((recentCount ?? 0) >= 5) {
    return { ok: false, error: dict.security.rateLimited };
  }

  const { data: inserted, error } = await admin
    .from("support_messages")
    .insert({
      user_id: session?.userId ?? null,
      sender_name: cleanName,
      sender_email: cleanEmail,
      subject: cleanSubject,
      message: cleanMessage,
    })
    .select("id")
    .single();

  if (error || !inserted) {
    console.error(
      "[support] Failed to insert into support_messages:",
      error?.message
    );
    const fallbackEmail = await sendSupportNotificationEmail({
      ticketId: `pending-db-${Date.now()}`,
      senderName: cleanName,
      senderEmail: cleanEmail,
      subject: cleanSubject,
      message: cleanMessage,
    });
    if (fallbackEmail.sent) {
      return { ok: true, emailSent: true };
    }
    return { ok: false, error: error?.message ?? dict.common.errorTitle };
  }

  const emailResult = await sendSupportNotificationEmail({
    ticketId: inserted.id,
    senderName: cleanName,
    senderEmail: cleanEmail,
    subject: cleanSubject,
    message: cleanMessage,
  });

  if (!emailResult.sent) {
    console.warn(
      "[support] Ticket saved to Supabase, but email notification failed:",
      emailResult.error
    );
  }

  revalidatePath("/admin");
  return { ok: true, emailSent: emailResult.sent };
}
