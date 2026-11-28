"use client";

import { Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";
import { getDictionary } from "@/i18n";
import { Button } from "@/components/ui/button";

export function ThemeToggle() {
  const dict = getDictionary("om");
  const { resolvedTheme, setTheme } = useTheme();

  return (
    <Button
      type="button"
      variant="ghost"
      size="icon"
      aria-label={dict.nav.toggleTheme}
      title={dict.nav.toggleTheme}
      onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}
    >
      <Sun className="size-4 dark:hidden" aria-hidden="true" />
      <Moon className="hidden size-4 dark:block" aria-hidden="true" />
    </Button>
  );
}
