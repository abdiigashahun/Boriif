import type { SupabaseClient } from "@supabase/supabase-js";

export interface RateLimitRule {
  action: "post_submit" | "comment_create" | "report_create";
  limit: number;
  windowSeconds: number;
}

export const RATE_LIMIT_RULES: Record<RateLimitRule["action"], RateLimitRule> = {
  post_submit: { action: "post_submit", limit: 5, windowSeconds: 900 },
  comment_create: { action: "comment_create", limit: 10, windowSeconds: 300 },
  report_create: { action: "report_create", limit: 10, windowSeconds: 900 },
};

export function checkSlidingWindowMemory(
  timestamps: number[],
  nowMs: number,
  limit: number,
  windowSeconds: number
): { allowed: boolean; nextTimestamps: number[] } {
  const cutoff = nowMs - windowSeconds * 1000;
  const active = timestamps.filter((t) => t > cutoff);
  if (active.length >= limit) {
    return { allowed: false, nextTimestamps: active };
  }
  return { allowed: true, nextTimestamps: [...active, nowMs] };
}

export async function consumeRateLimit(
  supabase: SupabaseClient,
  action: RateLimitRule["action"]
): Promise<boolean> {
  const rule = RATE_LIMIT_RULES[action];
  const { data, error } = await supabase.rpc("consume_rate_limit", {
    p_action: rule.action,
    p_limit: rule.limit,
    p_window_seconds: rule.windowSeconds,
  });

  if (error) {
    // Fail open only if migration 0008 has not been applied yet; otherwise honor RPC result
    return error.code === "PGRST202";
  }

  return data === true;
}
