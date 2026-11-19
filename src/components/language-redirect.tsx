"use client";

import { useEffect } from "react";
import { isLocale } from "@/i18n/types";
import { readCookie, writeCookie } from "@/lib/cookies";

export function LanguageRedirect() {
  useEffect(() => {
    if (typeof window === "undefined") return;

    const cookieLocale = readCookie("NEXT_LOCALE");
    const isValidCookie = Boolean(cookieLocale && isLocale(cookieLocale));

    if (isValidCookie && cookieLocale !== "en") {
      window.location.replace(`/${cookieLocale}`);
      return;
    }

    if (!cookieLocale) {
      const acceptLang = navigator.language || "";
      const preferred = acceptLang.split("-")[0].toLowerCase();

      if (preferred !== "en" && isLocale(preferred)) {
        writeCookie("NEXT_LOCALE", preferred, 365);
        window.location.replace(`/${preferred}`);
      }
    }
  }, []);

  return null;
}
