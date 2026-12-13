import type { MetadataRoute } from "next";
import { locales } from "@/i18n/routing";
import { SITE_PATHS, localeLanguageAlternates, localePath } from "@/lib/site";

/** Prerender so Googlebot never waits on a cold dynamic function. */
export const dynamic = "force-static";
export const revalidate = 3600;

export default function sitemap(): MetadataRoute.Sitemap {
  const entries: MetadataRoute.Sitemap = [];
  const now = new Date();

  for (const path of SITE_PATHS) {
    const languages = localeLanguageAlternates(path);
    const priority =
      path === "" ? 1 : path === "/contact" ? 0.8 : path === "/about" ? 0.85 : 0.9;
    const changeFrequency =
      path === "" || path === "/products" || path === "/clients"
        ? ("weekly" as const)
        : ("monthly" as const);

    for (const locale of locales) {
      entries.push({
        url: localePath(locale, path),
        lastModified: now,
        changeFrequency,
        priority,
        alternates: { languages },
      });
    }
  }

  return entries;
}
