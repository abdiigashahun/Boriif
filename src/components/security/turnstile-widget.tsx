"use client";

import { useEffect, useRef } from "react";
import { Turnstile, type TurnstileInstance } from "@marsidev/react-turnstile";
import { getDictionary } from "@/i18n";

interface TurnstileWidgetProps {
  onTokenChange: (token: string) => void;
  resetSignal?: number;
}

export function TurnstileWidget({
  onTokenChange,
  resetSignal = 0,
}: TurnstileWidgetProps) {
  const dict = getDictionary("om");
  const siteKey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY?.trim();
  const ref = useRef<TurnstileInstance | undefined>(undefined);

  useEffect(() => {
    if (resetSignal > 0) {
      onTokenChange("");
      ref.current?.reset();
    }
  }, [resetSignal, onTokenChange]);

  if (!siteKey) {
    return null;
  }

  return (
    <div className="space-y-1.5">
      <p className="text-xs font-medium text-muted-foreground">
        {dict.security.turnstileLabel}
      </p>
      <Turnstile
        ref={ref}
        siteKey={siteKey}
        onSuccess={(token) => onTokenChange(token)}
        onExpire={() => onTokenChange("")}
        onError={() => onTokenChange("")}
      />
    </div>
  );
}
