import { om, type Dictionary } from "./om";
import { en } from "./en";

export type Locale = "om" | "en";

export const DEFAULT_LOCALE: Locale = "om";

const dictionaries: Record<Locale, Dictionary> = {
  om,
  en,
};

export function getDictionary(locale: Locale = DEFAULT_LOCALE): Dictionary {
  return dictionaries[locale] ?? dictionaries.om;
}

export type CategorySlug = keyof typeof om.categories;

export const CATEGORY_SLUGS: readonly CategorySlug[] = [
  "saayinsii",
  "seenaa",
  "falaasama",
  "teeknooloojii",
  "barnoota-fi-jireenya",
  "yaada",
] as const;

export type { Dictionary };
