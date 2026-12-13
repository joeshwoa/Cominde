import { locales, type Locale } from "@/i18n/routing";

export const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL || "https://cominde.org";

export const SITE_NAME = "Cominde";
export const SITE_EMAIL = "hello@cominde.org";

/** Public pages (no admin/api). Leading slash omitted for root. */
export const SITE_PATHS = [
  "",
  "/about",
  "/products",
  "/clients",
  "/contact",
  "/privacy",
] as const;

export function absoluteUrl(path = ""): string {
  if (!path || path === "/") return SITE_URL;
  return `${SITE_URL}${path.startsWith("/") ? path : `/${path}`}`;
}

export function localePath(locale: string, path = ""): string {
  const suffix = !path || path === "/" ? "" : path.startsWith("/") ? path : `/${path}`;
  return `${SITE_URL}/${locale}${suffix}`;
}

/** hreflang map including x-default → English */
export function localeLanguageAlternates(path = ""): Record<string, string> {
  const languages = Object.fromEntries(
    locales.map((locale) => [locale, localePath(locale, path)]),
  ) as Record<string, string>;
  languages["x-default"] = localePath("en", path);
  return languages;
}

export function isPublicOutboundUrl(url: string | null | undefined): boolean {
  if (!url) return false;
  try {
    const u = new URL(url);
    if (!/^https?:$/i.test(u.protocol)) return false;
    const host = u.hostname.toLowerCase();
    const href = u.href.toLowerCase();
    // Never expose internal / CRM / staging hosts in SEO markup
    if (
      host.includes("localhost") ||
      host.endsWith(".local") ||
      href.includes("/crm") ||
      href.includes("shamel") ||
      href.includes("internal")
    ) {
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

export type PageMetaKey =
  | "home"
  | "about"
  | "products"
  | "clients"
  | "contact"
  | "privacy";

export function pagePathForMeta(key: PageMetaKey): string {
  if (key === "home") return "";
  return `/${key}`;
}

export type { Locale };
