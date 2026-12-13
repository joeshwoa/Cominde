import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import {
  SITE_NAME,
  SITE_URL,
  localeLanguageAlternates,
  localePath,
  pagePathForMeta,
  type PageMetaKey,
} from "@/lib/site";

function splitKeywords(raw: string | undefined): string[] | undefined {
  if (!raw) return undefined;
  const list = raw
    .split(",")
    .map((k) => k.trim())
    .filter(Boolean);
  return list.length ? list : undefined;
}

export async function buildPageMetadata(
  locale: string,
  page: PageMetaKey,
): Promise<Metadata> {
  const t = await getTranslations({ locale, namespace: "meta" });
  const path = pagePathForMeta(page);
  const canonical = localePath(locale, path);

  const title =
    page === "home" ? t("title") : t(`pages.${page}.title`);
  const description =
    page === "home"
      ? t("description")
      : t(`pages.${page}.description`);
  const keywordsRaw =
    page === "home" ? t("keywords") : t(`pages.${page}.keywords`);
  const keywords = splitKeywords(keywordsRaw);

  const ogImage = {
    url: absoluteOgImage(),
    width: 512,
    height: 512,
    alt: SITE_NAME,
  };

  return {
    title: page === "home" ? { absolute: title } : title,
    description,
    keywords,
    authors: [{ name: SITE_NAME, url: SITE_URL }],
    creator: SITE_NAME,
    publisher: SITE_NAME,
    category: "technology",
    robots: {
      index: true,
      follow: true,
      googleBot: {
        index: true,
        follow: true,
        "max-image-preview": "large",
        "max-snippet": -1,
        "max-video-preview": -1,
      },
    },
    openGraph: {
      title,
      description,
      url: canonical,
      siteName: t("siteName"),
      locale: ogLocale(locale),
      alternateLocale: ["en", "ar", "fr", "es", "de", "pt", "zh"].filter(
        (l) => l !== locale,
      ),
      type: "website",
      images: [ogImage],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [ogImage.url],
    },
    alternates: {
      canonical,
      languages: localeLanguageAlternates(path),
    },
  };
}

function absoluteOgImage(): string {
  return `${SITE_URL}/brand/cominde-mark.png`;
}

function ogLocale(locale: string): string {
  const map: Record<string, string> = {
    en: "en_US",
    ar: "ar_EG",
    fr: "fr_FR",
    es: "es_ES",
    de: "de_DE",
    pt: "pt_BR",
    zh: "zh_CN",
  };
  return map[locale] ?? locale;
}
