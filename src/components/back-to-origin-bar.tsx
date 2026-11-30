"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { getDictionary } from "@/i18n";

export function BackToOriginBar() {
  const pathname = usePathname();
  const dict = getDictionary("om");

  if (!pathname || pathname === "/") {
    return null;
  }

  return (
    <nav
      aria-label={dict.common.backHome}
      className="border-b border-border/60 bg-muted/30"
    >
      <div className="mx-auto flex max-w-5xl items-center px-4 py-2">
        <Link
          href="/"
          className="inline-flex h-8 items-center gap-1.5 rounded-md px-2.5 text-sm font-medium text-foreground transition-colors hover:bg-background"
        >
          <ArrowLeft className="size-4" aria-hidden="true" />
          <span>{dict.common.backHome}</span>
        </Link>
      </div>
    </nav>
  );
}
