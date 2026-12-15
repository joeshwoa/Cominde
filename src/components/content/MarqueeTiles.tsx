import Image from "next/image";
import { Link } from "@/i18n/navigation";
import {
  brandAssetUrl,
  pickI18n,
  type ClientCase,
  type Product,
} from "@/lib/types";

export function ProductMarqueeTiles({
  products,
  locale,
  visitLabel,
}: {
  products: Product[];
  locale: string;
  visitLabel: string;
}) {
  return (
    <>
      {products.map((product) => {
        const icon = brandAssetUrl(product.icon_path);
        const description = pickI18n(product.description_i18n, locale);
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
                {visitLabel}
              </span>
              {description ? (
                <span className="marquee-tile__desc">{description}</span>
              ) : null}
            </span>
          </>
        );

        return (
          <Link
            key={product.id}
            href={`/products/${product.slug}`}
            className="marquee-tile"
            data-cta={`marquee-product-${product.slug}`}
          >
            {inner}
          </Link>
        );
      })}
    </>
  );
}

export function ClientMarqueeTiles({
  clients,
  locale,
  visitLabel,
}: {
  clients: ClientCase[];
  locale: string;
  visitLabel: string;
}) {
  return (
    <>
      {clients.map((client) => {
        const icon = brandAssetUrl(client.icon_path);
        const description = pickI18n(client.description_i18n, locale);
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
              <span className="marquee-tile__meta">{visitLabel}</span>
              {description ? (
                <span className="marquee-tile__desc">{description}</span>
              ) : null}
            </span>
          </>
        );

        return (
          <Link
            key={client.id}
            href={`/clients/${client.slug}`}
            className="marquee-tile"
            data-cta={`marquee-client-${client.slug}`}
          >
            {inner}
          </Link>
        );
      })}
    </>
  );
}

