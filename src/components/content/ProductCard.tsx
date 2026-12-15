import Image from "next/image";
import { Link } from "@/i18n/navigation";
import { detailLinks, getShowcase } from "@/lib/showcase";
import {
  brandAssetUrl,
  pickI18n,
  type OutboundLink,
  type Product,
} from "@/lib/types";

type LinkLabels = {
  play: string;
  website: string;
  appStore: string;
  appStoreComingSoon: string;
  visit: string;
  comingSoon: string;
};

function linkLabel(link: OutboundLink, labels: LinkLabels): string {
  if (link.label) return link.label;
  switch (link.type) {
    case "play":
      return labels.play;
    case "website":
      return labels.website;
    case "app_store":
      return link.status === "coming_soon"
        ? labels.appStoreComingSoon
        : labels.appStore;
    default:
      return labels.visit;
  }
}

export function ProductCard({
  product,
  locale,
  labels,
}: {
  product: Product;
  locale: string;
  labels: LinkLabels;
}) {
  const description = pickI18n(product.description_i18n, locale);
  const icon = brandAssetUrl(product.icon_path);
  const links = detailLinks(product, getShowcase(product.slug, "product"));

  return (
    <article className="content-row content-row--linked">
      <div className="content-row__icon">
        {icon ? (
          <Image
            src={icon}
            alt={`${product.name} logo`}
            width={56}
            height={56}
          />
        ) : (
          <span aria-hidden>{product.name.slice(0, 1)}</span>
        )}
      </div>
      <div className="content-row__body">
        <h2>
          <Link href={`/products/${product.slug}`} className="content-row__title-link">
            {product.name}
          </Link>
        </h2>
        <p>{description}</p>
        {links.length > 0 ? (
          <div className="content-row__links">
            {links.map((link, i) => {
              const text = linkLabel(link, labels);
              const key = `${link.type}-${i}`;
              if (link.url && link.status !== "coming_soon") {
                return (
                  <a
                    key={key}
                    href={link.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    data-cta={`product-${product.slug}-${link.type}`}
                  >
                    {text} →
                  </a>
                );
              }
              return (
                <span key={key} className="content-row__badge">
                  {text}
                </span>
              );
            })}
          </div>
        ) : (
          <span className="muted">{labels.comingSoon}</span>
        )}
      </div>
    </article>
  );
}
