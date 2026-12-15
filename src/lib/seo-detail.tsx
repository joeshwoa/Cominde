import type { Metadata } from "next";
import {
  SITE_NAME,
  SITE_URL,
  absoluteUrl,
  localeLanguageAlternates,
  localePath,
} from "@/lib/site";
import { brandAssetUrl, pickI18n, type ClientCase, type Product } from "@/lib/types";
import { getShowcase } from "@/lib/showcase";

type Kind = "product" | "client";

function pathFor(kind: Kind, slug: string) {
  return `/${kind === "client" ? "clients" : "products"}/${slug}`;
}

export function buildDetailMetadata(
  locale: string,
  kind: Kind,
  item: Product | ClientCase,
): Metadata {
  const title = kind === "client" ? (item as ClientCase).name : (item as Product).name;
  const showcase = getShowcase(item.slug, kind);
  const description =
    pickI18n(item.description_i18n, locale) || showcase.tagline || `${title} by ${SITE_NAME}`;
  const path = pathFor(kind, item.slug);
  const icon = brandAssetUrl(item.icon_path);
  const image = icon ? (icon.startsWith("http") ? icon : absoluteUrl(icon)) : `${SITE_URL}/brand/cominde-mark.png`;
  const canonical = localePath(locale, path);
  return {
    title,
    description,
    alternates: { canonical, languages: localeLanguageAlternates(path) },
    openGraph: {
      title: `${title} · ${SITE_NAME}`,
      description,
      url: canonical,
      type: "website",
      images: [{ url: image, width: 512, height: 512, alt: title }],
    },
    twitter: { card: "summary", title, description, images: [image] },
  };
}

export function DetailJsonLd({
  kind,
  item,
  locale,
}: {
  kind: Kind;
  item: Product | ClientCase;
  locale: string;
}) {
  const name = kind === "client" ? (item as ClientCase).name : (item as Product).name;
  const icon = brandAssetUrl(item.icon_path);
  const data: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": kind === "client" ? "CreativeWork" : "SoftwareApplication",
    name,
    description: pickI18n(item.description_i18n, locale),
    url: localePath(locale, pathFor(kind, item.slug)),
    publisher: { "@type": "Organization", name: SITE_NAME, url: SITE_URL },
  };
  if (kind === "product") data.applicationCategory = "BusinessApplication";
  if (icon) data.image = icon.startsWith("http") ? icon : absoluteUrl(icon);
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }}
    />
  );
}
