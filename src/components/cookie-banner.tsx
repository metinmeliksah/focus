"use client";

import { useEffect, useState } from "react";
import type { Dictionary } from "@/i18n/types";
import { isLocale, Locale } from "@/i18n/types";
import { readCookie } from "@/lib/cookies";

export function CookieBanner({ dict, currentLocale }: { dict: Dictionary, currentLocale: Locale }) {
  const [show, setShow] = useState(false);

  useEffect(() => {
    const checkAndShow = () => {
      const hasSeenLang = localStorage.getItem("ff-lang-suggested");
      const hasCookieLang = readCookie("NEXT_LOCALE");
      const browserLang = (navigator.language || "").split("-")[0].toLowerCase();

      const willShowLang =
        !hasSeenLang &&
        !hasCookieLang &&
        browserLang !== currentLocale &&
        isLocale(browserLang);

      if (willShowLang) return;

      const consent = localStorage.getItem("ff-cookie-consent");
      if (!consent) setShow(true);
    };

    checkAndShow();
    window.addEventListener("ff-lang-resolved", checkAndShow);
    return () => window.removeEventListener("ff-lang-resolved", checkAndShow);
  }, [currentLocale]);

  if (!show) return null;

  const handleAccept = () => {
    localStorage.setItem("ff-cookie-consent", "true");
    setShow(false);
  };

  return (
    <div style={{
      position: "fixed",
      bottom: "20px",
      left: "50%",
      transform: "translateX(-50%)",
      width: "calc(100% - 40px)",
      maxWidth: "540px",
      background: "var(--surface-alt)",
      border: "1px solid var(--border-strong)",
      padding: "1rem 1.4rem",
      borderRadius: "16px",
      display: "flex",
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      gap: "1.5rem",
      zIndex: 1000,
      boxShadow: "0 14px 40px rgba(0,0,0,0.45)",
      backdropFilter: "blur(24px)",
      WebkitBackdropFilter: "blur(24px)",
    }}>
      <p style={{ fontSize: "0.85rem", color: "var(--fg)", lineHeight: 1.5, textAlign: "left", margin: 0, flex: 1 }}>
        {dict.cookieConsent.message}
      </p>
      <button 
        onClick={handleAccept}
        type="button"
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
          transition: "transform 0.15s, box-shadow 0.15s"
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
        {dict.cookieConsent.accept}
      </button>
    </div>
  );
}
