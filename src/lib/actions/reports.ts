"use server";

import { createClient } from "@/lib/supabase/server";
import { assertActionActiveUser } from "@/lib/auth/guards";
import { createReportSchema } from "@/lib/reports/schemas";
import { sanitizePlainText } from "@/lib/security/sanitize";
import { consumeRateLimit } from "@/lib/security/rate-limit";
import { getDictionary } from "@/i18n";

export async function createReportAction(input: {
  targetType: "post" | "comment";
  targetId: string;
  reason: string;
  details?: string;
}): Promise<{ ok: boolean; error?: string }> {
  const dict = getDictionary("om");
  const session = await assertActionActiveUser();

  const parsed = createReportSchema.safeParse({
    targetType: input.targetType,
    targetId: input.targetId,
    reason: input.reason,
    details: input.details ?? "",
  });

  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? dict.common.errorTitle,
    };
  }

  const supabase = await createClient();
  if (!supabase) {
    return { ok: false, error: dict.auth.setupRequired };
  }

  const allowedByRateLimit = await consumeRateLimit(supabase, "report_create");
  if (!allowedByRateLimit) {
    return { ok: false, error: dict.security.rateLimited };
  }

  const cleanDetails = sanitizePlainText(parsed.data.details);

  const payload = {
    reporter_id: session.userId,
    target_type: parsed.data.targetType,
    post_id: parsed.data.targetType === "post" ? parsed.data.targetId : null,
    comment_id: parsed.data.targetType === "comment" ? parsed.data.targetId : null,
    reason: parsed.data.reason,
    details: cleanDetails,
  };

  const { error } = await supabase.from("reports").insert(payload);

  if (error) {
    if (error.code === "23505") {
      return { ok: true };
    }
    return { ok: false, error: error.message };
  }

  return { ok: true };
}
