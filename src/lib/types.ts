export type I18nText = Record<string, string>;

export type OutboundLinkType = "play" | "website" | "app_store" | "other";

/** @deprecated Prefer OutboundLinkType */
export type ClientLinkType = OutboundLinkType;

export type OutboundLink = {
  type: OutboundLinkType | string;
  url?: string | null;
  /** When set (e.g. coming_soon), render as a badge — never invent a URL. */
  status?: "coming_soon" | string | null;
  label?: string | null;
};

/** @deprecated Prefer OutboundLink */
export type ClientLink = OutboundLink;

export type Product = {
  id: string;
  slug: string;
  name: string;
  description_i18n: I18nText;
  url: string | null;
  icon_path: string | null;
  links?: OutboundLink[] | null;
  sort: number;
  published: boolean;
};

export type ClientCase = {
  id: string;
  slug: string;
  client_name: string;
  name: string;
  description_i18n: I18nText;
  url: string | null;
  icon_path: string | null;
  links?: OutboundLink[] | null;
  sort: number;
  published: boolean;
};

export function pickI18n(
  map: I18nText | null | undefined,
  locale: string,
  fallback = "",
): string {
  if (!map) return fallback;
  return map[locale] || map.en || Object.values(map)[0] || fallback;
}

export function brandAssetUrl(path: string | null | undefined): string | null {
  if (!path) return null;
  if (path.startsWith("http") || path.startsWith("/")) return path;
  const base = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!base) return null;
  return `${base}/storage/v1/object/public/brand/${path}`;
}

function isSafePublicLink(url: string | null | undefined): boolean {
  if (!url) return false;
  try {
    const u = new URL(url);
    if (!/^https?:$/i.test(u.protocol)) return false;
    const href = u.href.toLowerCase();
    // Never surface internal CRM / private tooling URLs in the public UI
    if (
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

export function outboundLinks(
  item: Pick<Product | ClientCase, "links" | "url">,
): OutboundLink[] {
  if (Array.isArray(item.links) && item.links.length > 0) {
    return item.links.filter(
      (link) =>
        link.status === "coming_soon" || isSafePublicLink(link.url ?? null),
    );
  }
  if (isSafePublicLink(item.url)) {
    return [{ type: "website", url: item.url }];
  }
  return [];
}

/** @deprecated Prefer outboundLinks */
export function clientOutboundLinks(
  client: Pick<ClientCase, "links" | "url">,
): OutboundLink[] {
  return outboundLinks(client);
}
