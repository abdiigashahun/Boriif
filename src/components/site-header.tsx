import { Suspense } from "react";
import Link from "next/link";
import { BookOpen } from "lucide-react";
import { getDictionary } from "@/i18n";
import { UserNav } from "@/components/user-nav";
import { ThemeToggle } from "@/components/theme-toggle";
import { MobileNav } from "@/components/mobile-nav";

export function SiteHeader() {
  const dict = getDictionary("om");

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-background/95 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-5xl items-center justify-between gap-4 px-4">
        <div className="flex items-center gap-6">
          <Link
            href="/"
            className="flex items-center gap-2 font-bold tracking-tight text-foreground"
          >
            <BookOpen className="size-5 text-primary" aria-hidden="true" />
            <span className="text-lg">{dict.brand.name}</span>
          </Link>

          <nav aria-label={dict.nav.home} className="hidden items-center gap-5 text-sm md:flex">
            <Link href="/" className="text-muted-foreground transition-colors hover:text-foreground">
              {dict.nav.home}
            </Link>
            <Link
              href="/#categories"
              className="text-muted-foreground transition-colors hover:text-foreground"
            >
              {dict.nav.categories}
            </Link>
            <Link
              href="/write"
              className="text-muted-foreground transition-colors hover:text-foreground"
            >
              {dict.nav.write}
            </Link>
            <Link
              href="/rules"
              className="text-muted-foreground transition-colors hover:text-foreground"
            >
              {dict.nav.rules}
            </Link>
          </nav>
        </div>

        <div className="flex items-center gap-2">
          <ThemeToggle />
          <Suspense fallback={<div className="h-9 w-28 animate-pulse rounded-md bg-muted" />}>
            <UserNav />
          </Suspense>
          <MobileNav />
        </div>
      </div>
    </header>
  );
}
