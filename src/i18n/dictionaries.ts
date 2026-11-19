import { en } from "./en";
import { tr } from "./tr";
import { es } from "./es";
import { pt } from "./pt";
import { de } from "./de";
import { Dictionary, isLocale, Locale, locales } from "./types";

export const dictionaries: Record<Locale, Dictionary> = {
  en,
  tr,
  es,
  pt,
  de,
};

export { isLocale, locales };
export type { Dictionary, Locale };
