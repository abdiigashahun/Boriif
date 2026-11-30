"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { ArrowLeft, Home } from "lucide-react";
import { getDictionary } from "@/i18n";
import { Button } from "@/components/ui/button";

function hasSameOriginReferrer(): boolean {
  if (typeof document === "undefined" || !document.referrer) {
    return false;
  }
  try {
    return new URL(document.referrer).origin === window.location.origin;
  } catch {
    return false;
  }
}

export function BackToOriginBar() {
  const pathname = usePathname();
  const router = useRouter();
  const dict = getDictionary("om");
  const historyRef = useRef<string[]>([]);

  useEffect(() => {
    if (!pathname) return;
    const stack = historyRef.current;
    if (stack[stack.length - 1] === pathname) return;

    if (stack.length >= 2 && stack[stack.length - 2] === pathname) {
      stack.pop();
      return;
    }

    stack.push(pathname);
  }, [pathname]);

  if (!pathname || pathname === "/") {
    return null;
  }

  function handleBack() {
    const hasInAppPrevious = historyRef.current.length > 1;
    const canUseBrowserBack =
      typeof window !== "undefined" &&
      window.history.length > 1 &&
      (hasInAppPrevious || hasSameOriginReferrer());

    if (canUseBrowserBack) {
      router.back();
      return;
    }

    router.push("/");
  }

  return (
    <nav
      aria-label={dict.common.backHome}
      className="border-b border-border/60 bg-muted/30"
    >
      <div className="mx-auto flex max-w-5xl items-center gap-2 px-4 py-2">
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={handleBack}
          aria-label={dict.nav.back}
          className="h-8 gap-1.5 px-2.5 text-sm font-medium text-foreground hover:bg-background"
        >
          <ArrowLeft className="size-4" aria-hidden="true" />
          <span>{dict.nav.back}</span>
        </Button>

        <span className="text-muted-foreground/50" aria-hidden="true">
          /
        </span>

        <Link
          href="/"
          className="inline-flex h-8 items-center gap-1.5 rounded-md px-2 text-xs font-medium text-muted-foreground transition-colors hover:bg-background hover:text-foreground"
        >
          <Home className="size-3.5" aria-hidden="true" />
          <span>{dict.nav.home}</span>
        </Link>
      </div>
    </nav>
  );
}
