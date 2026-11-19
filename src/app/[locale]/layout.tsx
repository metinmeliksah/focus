import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import "../globals.css";
import { CookieBanner } from "@/components/cookie-banner";
import { dictionaries } from "@/i18n/dictionaries";
import { isLocale } from "@/i18n/types";
import {
  getWebApplicationJsonLd,
  sharedMetadata,
  sharedViewport,
  THEME_INIT_SCRIPT,
} from "@/lib/seo";

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ["latin", "latin-ext"],
  display: "swap",
  variable: "--font-sans",
});

export const metadata: Metadata = sharedMetadata;
export const viewport: Viewport = sharedViewport;

export default async function LocaleLayout({
  children,
  params,
}: Readonly<{
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}>) {
  const { locale } = await params;
  const dict = isLocale(locale) ? dictionaries[locale] : undefined;

  return (
    <html lang={locale} className={`h-full antialiased ${plusJakartaSans.variable}`} suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: THEME_INIT_SCRIPT,
          }}
        />
        {/* Structured data – WebApplication */}
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(getWebApplicationJsonLd()),
          }}
        />
      </head>
      <body className="min-h-full flex flex-col">
        {children}
        {dict && isLocale(locale) && <CookieBanner dict={dict} currentLocale={locale} />}
      </body>
    </html>
  );
}
