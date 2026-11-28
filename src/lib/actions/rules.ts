"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { assertActionActiveUser } from "@/lib/auth/guards";
import { getDictionary } from "@/i18n";

const acceptRulesSchema = z.object({
  accepted: z.literal("on"),
});

export interface RulesActionState {
  status: "idle" | "error";
  message?: string;
}

export async function acceptRulesAction(
  _prevState: RulesActionState,
  formData: FormData
): Promise<RulesActionState> {
  const dict = getDictionary("om");
  const parsed = acceptRulesSchema.safeParse({
    accepted: formData.get("accepted"),
  });

  if (!parsed.success) {
    return { status: "error", message: dict.rules.mustAcceptNotice };
  }

  await assertActionActiveUser();
  const supabase = await createClient();
  if (!supabase) {
    return { status: "error", message: dict.auth.setupRequired };
  }

  const { error } = await supabase.rpc("accept_community_rules");
  if (error) {
    return { status: "error", message: error.message };
  }

  revalidatePath("/rules");
  revalidatePath("/write");
  revalidatePath("/settings");
  revalidatePath("/", "layout");
  redirect("/write");
}
