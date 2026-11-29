import Link from "next/link";
import { getDictionary } from "@/i18n";
import { OdaaLogo } from "@/components/odaa-logo";

export function SiteFooter() {
  const dict = getDictionary("om");

  return (
    <footer className="border-t border-border bg-card/50">
      <div className="mx-auto flex max-w-5xl flex-col gap-3 px-4 py-8 text-sm text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2">
          <OdaaLogo className="size-5" />
          <span>
            <span className="font-semibold text-foreground">{dict.brand.name}</span>{" "}
            — {dict.brand.footerNote}
          </span>
        </div>
        <div className="flex items-center gap-4">
          <Link href="/rules" className="hover:text-foreground hover:underline">
            {dict.nav.rules}
          </Link>
          <Link href="/write" className="hover:text-foreground hover:underline">
            {dict.nav.write}
          </Link>
          <a href="/rss.xml" className="hover:text-foreground hover:underline">
            RSS
          </a>
        </div>
      </div>
    </footer>
  );
}
