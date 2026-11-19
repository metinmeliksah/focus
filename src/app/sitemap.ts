import type { MetadataRoute } from "next";
import { locales } from "@/i18n/types";
import { SITE_URL } from "@/lib/site";

export const dynamic = "force-static";

export default function sitemap(): MetadataRoute.Sitemap {
  const lastModified = new Date();
  const entries: MetadataRoute.Sitemap = [
    {
      url: `${SITE_URL}/`,
      lastModified,
      changeFrequency: "monthly",
      priority: 1,
    },
  ];

  for (const locale of locales) {
    entries.push({
      url: `${SITE_URL}/${locale}/`,
      lastModified,
      changeFrequency: "monthly",
      priority: 0.9,
    });
  }

  return entries;
}
