"use client";

import { useState } from "react";
import Link from "next/link";
import { Menu, X } from "lucide-react";
import { getDictionary } from "@/i18n";
import { Button } from "@/components/ui/button";

export function MobileNav() {
  const dict = getDictionary("om");
  const [open, setOpen] = useState(false);

  const links = [
    { href: "/", label: dict.nav.home },
    { href: "/#categories", label: dict.nav.categories },
    { href: "/write", label: dict.nav.write },
    { href: "/my-posts", label: dict.nav.myPosts },
    { href: "/rules", label: dict.nav.rules },
  ];

  return (
    <div className="md:hidden">
      <Button
        type="button"
        variant="ghost"
        size="icon"
        aria-expanded={open}
        aria-controls="mobile-nav-menu"
        aria-label={open ? dict.nav.closeMenu : dict.nav.openMenu}
        onClick={() => setOpen((prev) => !prev)}
      >
        {open ? (
          <X className="size-5" aria-hidden="true" />
        ) : (
          <Menu className="size-5" aria-hidden="true" />
        )}
      </Button>

      {open && (
        <nav
          id="mobile-nav-menu"
          aria-label={dict.nav.home}
          className="absolute inset-x-0 top-16 z-50 border-b border-border bg-background px-4 py-4 shadow-md"
        >
          <ul className="flex flex-col gap-1">
            {links.map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  onClick={() => setOpen(false)}
                  className="block rounded-md px-3 py-2 text-sm font-medium text-foreground hover:bg-secondary"
                >
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      )}
    </div>
  );
}
