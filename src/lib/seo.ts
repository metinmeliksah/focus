import type { Metadata, Viewport } from "next";
import { locales } from "@/i18n/types";
import { SITE_NAME, SITE_URL } from "./site";

export function getLocaleAlternates(pathSuffix = ""): Metadata["alternates"] {
  const normalizedSuffix = pathSuffix
    ? pathSuffix.startsWith("/")
      ? pathSuffix
      : `/${pathSuffix}`
    : "";

  const languages: Record<string, string> = {};
  for (const locale of locales) {
    languages[locale] = `${SITE_URL}/${locale}${normalizedSuffix}`;
  }

  return {
    canonical: `${SITE_URL}${normalizedSuffix}`,
    languages,
  };
}

export const sharedMetadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: `Pomodoro Tool & Focus Tracker - ${SITE_NAME}`,
    template: `%s - ${SITE_NAME}`,
  },
  description:
    "A minimalist, distraction-free Pomodoro tool and focus tracker by Melikşah that helps you stay focused, track your sessions, and build deep work habits. Free, offline-capable and privacy-first.",
  keywords: [
    "pomodoro timer",
    "pomodoro tool",
    "focus timer",
    "productivity",
    "pomodoro technique",
    "work timer",
    "study timer",
    "time management",
    "focus app",
    "deep work",
    "task tracker",
  ],
  authors: [{ name: SITE_NAME }],
  creator: SITE_NAME,
  publisher: SITE_NAME,
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  manifest: "/manifest.webmanifest",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "Pomodoro",
  },
  icons: {
    icon: [
      { url: "/favicon.png", sizes: "64x64", type: "image/png" },
      { url: "/icon-192.png", sizes: "192x192", type: "image/png" },
    ],
    apple: [{ url: "/apple-touch-icon.png", sizes: "180x180", type: "image/png" }],
  },
  alternates: getLocaleAlternates(),
  openGraph: {
    type: "website",
    locale: "en_US",
    url: SITE_URL,
    title: `Pomodoro Tool & Focus Tracker - ${SITE_NAME}`,
    description:
      "A minimalist, distraction-free Pomodoro tool. Track sessions, build streaks, stay in flow.",
    siteName: SITE_NAME,
  },
  twitter: {
    card: "summary_large_image",
    title: `Pomodoro Tool & Focus Tracker - ${SITE_NAME}`,
    description:
      "A minimalist, distraction-free Pomodoro tool. Track sessions, build streaks, stay in flow.",
  },
  category: "productivity",
};

export const sharedViewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  themeColor: [
    { media: "(prefers-color-scheme: dark)", color: "#090d18" },
    { media: "(prefers-color-scheme: light)", color: "#eef2ff" },
  ],
};

export function getWebApplicationJsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": "WebApplication",
    name: SITE_NAME,
    url: SITE_URL,
    description:
      "A minimalist, distraction-free Pomodoro tool that helps you stay focused and track your sessions.",
    applicationCategory: "ProductivityApplication",
    operatingSystem: "Any",
    browserRequirements: "Requires JavaScript",
    offers: {
      "@type": "Offer",
      price: "0",
      priceCurrency: "USD",
    },
  };
}

export const THEME_INIT_SCRIPT = `
(function() {
  try {
    var cookieMatch = document.cookie.match(/(^|;\\s*)focus-theme=([^;]*)/);
    var cookieVal = cookieMatch ? cookieMatch[2] : null;
    var storageVal = localStorage.getItem('focus-theme-local');
    var pref = cookieVal || storageVal;
    if (pref === 'dark' || pref === 'light') {
      document.documentElement.setAttribute('data-theme', pref);
    } else {
      var isLight = window.matchMedia('(prefers-color-scheme: light)').matches;
      document.documentElement.setAttribute('data-theme', isLight ? 'light' : 'dark');
    }
  } catch(e) {}
})();
`;
