import Image from "next/image";
import {
  brandAssetUrl,
  outboundLinks,
  pickI18n,
  type ClientCase,
  type Product,
} from "@/lib/types";

export function ProductMarqueeTiles({
  products,
  locale,
  visitLabel,
  comingSoonLabel,
}: {
  products: Product[];
  locale: string;
  visitLabel: string;
  comingSoonLabel: string;
}) {
  return (
    <>
      {products.map((product) => {
        const icon = brandAssetUrl(product.icon_path);
        const description = pickI18n(product.description_i18n, locale);
        const links = outboundLinks(product);
        const primary =
          links.find(
            (l) =>
              l.url && l.status !== "coming_soon" && l.type === "website",
          ) ?? links.find((l) => l.url && l.status !== "coming_soon");
        const href =
          primary?.url ??
          (isPublicUrl(product.url ?? "") ? product.url : null);
        const inner = (
          <>
            <span className="marquee-tile__mark">
              {icon ? (
                <Image
                  src={icon}
                  alt={`${product.name} logo`}
                  width={40}
                  height={40}
                />
              ) : (
                <span aria-hidden>{product.name.slice(0, 1)}</span>
              )}
            </span>
            <span className="marquee-tile__copy">
              <span className="marquee-tile__title">{product.name}</span>
              <span className="marquee-tile__meta">
                {href ? visitLabel : comingSoonLabel}
              </span>
              {description ? (
                <span className="marquee-tile__desc">{description}</span>
              ) : null}
            </span>
          </>
        );

        if (href) {
          return (
            <a
              key={product.id}
              href={href}
              className="marquee-tile"
              target="_blank"
              rel="noopener noreferrer"
              data-cta={`marquee-product-${product.slug}`}
            >
              {inner}
            </a>
          );
        }

        return (
          <span key={product.id} className="marquee-tile marquee-tile--static">
            {inner}
          </span>
        );
      })}
    </>
  );
}

export function ClientMarqueeTiles({
  clients,
  locale,
  visitLabel,
  internalLabel,
}: {
  clients: ClientCase[];
  locale: string;
  visitLabel: string;
  internalLabel: string;
}) {
  return (
    <>
      {clients.map((client) => {
        const icon = brandAssetUrl(client.icon_path);
        const description = pickI18n(client.description_i18n, locale);
        const links = outboundLinks(client);
        const primary = links.find(
          (l) => l.url && l.status !== "coming_soon",
        );
        const href = primary?.url ?? null;
        const meta = href ? visitLabel : internalLabel;
        const inner = (
          <>
            <span className="marquee-tile__mark">
              {icon ? (
                <Image
                  src={icon}
                  alt={`${client.client_name} logo`}
                  width={40}
                  height={40}
                />
              ) : (
                <span aria-hidden>{client.client_name.slice(0, 1)}</span>
              )}
            </span>
            <span className="marquee-tile__copy">
              <span className="marquee-tile__eyebrow">{client.client_name}</span>
              <span className="marquee-tile__title">{client.name}</span>
              <span className="marquee-tile__meta">{meta}</span>
              {description ? (
                <span className="marquee-tile__desc">{description}</span>
              ) : null}
            </span>
          </>
        );

        if (href) {
          return (
            <a
              key={client.id}
              href={href}
              className="marquee-tile"
              target="_blank"
              rel="noopener noreferrer"
              data-cta={`marquee-client-${client.slug}`}
            >
              {inner}
            </a>
          );
        }

        return (
          <span key={client.id} className="marquee-tile marquee-tile--static">
            {inner}
          </span>
        );
      })}
    </>
  );
}

function isPublicUrl(url: string): boolean {
  try {
    const u = new URL(url);
    if (!/^https?:$/i.test(u.protocol)) return false;
    const href = u.href.toLowerCase();
    return !(
      href.includes("/crm") ||
      href.includes("shamel") ||
      href.includes("internal")
    );
  } catch {
    return false;
  }
}
