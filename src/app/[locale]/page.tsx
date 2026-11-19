import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PomodoroApp } from "@/components/pomodoro-app";
import { dictionaries } from "@/i18n/dictionaries";
import { isLocale, locales } from "@/i18n/types";
import { getLocaleAlternates } from "@/lib/seo";
import { SITE_URL } from "@/lib/site";

export async function generateMetadata(props: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const params = await props.params;
  if (!isLocale(params.locale)) return {};

  const locale = params.locale;
  const dict = dictionaries[locale];

  return {
    title: { absolute: dict.seo.title },
    description: dict.seo.description,
    alternates: {
      ...getLocaleAlternates(),
      canonical: `${SITE_URL}/${locale}`,
    },
    openGraph: {
      title: dict.seo.title,
      description: dict.seo.description,
      url: `${SITE_URL}/${locale}`,
      locale,
    },
    twitter: {
      title: dict.seo.title,
      description: dict.seo.description,
    },
  };
}

export function generateStaticParams() {
  return locales.map((locale) => ({ locale }));
}

export default async function LocalePage(props: {
  params: Promise<{ locale: string }>;
}) {
  const params = await props.params;
  if (!isLocale(params.locale)) {
    notFound();
  }

  return <PomodoroApp dict={dictionaries[params.locale]} locale={params.locale} />;
}
