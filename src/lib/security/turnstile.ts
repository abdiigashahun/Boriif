import "server-only";
import { headers } from "next/headers";

export function isTurnstileConfigured(): boolean {
  const siteKey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY?.trim() ?? "";
  const secretKey = process.env.TURNSTILE_SECRET_KEY?.trim() ?? "";
  return siteKey.length > 0 && secretKey.length > 0;
}

export async function verifyTurnstileToken(token: string | null | undefined): Promise<boolean> {
  const secretKey = process.env.TURNSTILE_SECRET_KEY?.trim() ?? "";
  const siteKey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY?.trim() ?? "";

  if (!secretKey || !siteKey) {
    // Allow local development before keys are provisioned, fail closed in production if secret exists
    return process.env.NODE_ENV !== "production";
  }

  if (!token || token.trim().length === 0) {
    return false;
  }

  try {
    const headerStore = await headers();
    const remoteIp = headerStore.get("x-forwarded-for")?.split(",")[0]?.trim();

    const body = new URLSearchParams();
    body.append("secret", secretKey);
    body.append("response", token.trim());
    if (remoteIp) {
      body.append("remoteip", remoteIp);
    }

    const res = await fetch(
      "https://challenges.cloudflare.com/turnstile/v0/siteverify",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/x-www-form-urlencoded",
        },
        body,
      }
    );

    if (!res.ok) {
      return false;
    }

    const outcome = (await res.json()) as { success?: boolean };
    return outcome.success === true;
  } catch {
    return false;
  }
}
