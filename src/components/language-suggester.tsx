"use client";

import { useMemo, useState } from "react";
import { dictionaries, isLocale, Locale } from "@/i18n/dictionaries";
import { readCookie, writeCookie } from "@/lib/cookies";
import { useIsClient } from "@/lib/use-is-client";

export function LanguageSuggester({ currentLocale }: { currentLocale: Locale }) {
  const isClient = useIsClient();
  const [dismissed, setDismissed] = useState(false);

  const suggestion = useMemo(() => {
    if (!isClient || dismissed) return null;

    const hasSeen = localStorage.getItem("ff-lang-suggested");
    const hasCookie = readCookie("NEXT_LOCALE");
    if (hasSeen || hasCookie) return null;

    const browserLang = (navigator.language || "").split("-")[0].toLowerCase();
    if (browserLang !== currentLocale && isLocale(browserLang)) {
      const dict = dictionaries[browserLang];
      return {
        locale: browserLang,
        message: dict.langPopup.message,
        yes: dict.langPopup.yes,
        no: dict.langPopup.no,
      };
    }

    return null;
  }, [isClient, dismissed, currentLocale]);

  if (!suggestion) return null;

  const handleYes = () => {
    localStorage.setItem("ff-lang-suggested", "true");
    writeCookie("NEXT_LOCALE", suggestion.locale, 365);
    window.location.href = suggestion.locale === "en" ? "/" : `/${suggestion.locale}`;
  };

  const handleNo = () => {
    localStorage.setItem("ff-lang-suggested", "true");
    setDismissed(true);
    window.dispatchEvent(new Event("ff-lang-resolved"));
  };

  return (
    <div
      style={{
        position: "fixed",
        bottom: "24px",
        left: "50%",
        transform: "translateX(-50%)",
        background: "var(--surface)",
        color: "var(--fg)",
        padding: "16px 24px",
        borderRadius: "12px",
        boxShadow: "0 8px 32px rgba(0,0,0,0.2)",
        display: "flex",
        flexDirection: "column",
        gap: "12px",
        zIndex: 9999,
        border: "1px solid var(--border)",
        maxWidth: "90vw",
        width: "max-content",
        textAlign: "center",
      }}
    >
      <p style={{ margin: 0, fontSize: "15px", fontWeight: "500" }}>{suggestion.message}</p>
      <div style={{ display: "flex", gap: "12px", justifyContent: "center" }}>
        <button
          type="button"
          onClick={handleYes}
          style={{
            background: "var(--accent)",
            color: "#fff",
            border: "none",
            padding: "0.7rem 1.4rem",
            borderRadius: "10px",
            fontWeight: 700,
            cursor: "pointer",
            fontSize: "0.85rem",
            boxShadow: "var(--shadow-btn)",
            flexShrink: 0,
            transition: "transform 0.15s, box-shadow 0.15s",
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.transform = "scale(1.05)";
            e.currentTarget.style.boxShadow = "0 14px 30px var(--accent-glow)";
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.transform = "scale(1)";
            e.currentTarget.style.boxShadow = "var(--shadow-btn)";
          }}
        >
          {suggestion.yes}
        </button>
        <button
          type="button"
          onClick={handleNo}
          style={{
            background: "transparent",
            color: "var(--muted)",
            border: "1px solid var(--border)",
            borderRadius: "6px",
            padding: "8px 16px",
            cursor: "pointer",
          }}
        >
          {suggestion.no}
        </button>
      </div>
    </div>
  );
}
