import Image from "next/image";
import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import {
  brandAssetUrl,
  pickI18n,
  type ClientCase,
  type OutboundLink,
  type Product,
} from "@/lib/types";
import { detailLinks, getShowcase } from "@/lib/showcase";

type Props =
  | { kind: "product"; item: Product; locale: string }
  | { kind: "client"; item: ClientCase; locale: string };

export async function DetailPage(props: Props) {
  const { kind, locale } = props;
  const t = await getTranslations("detail");
  const item = props.item;
  const showcase = getShowcase(item.slug, kind);
  const links = detailLinks(item, showcase);
  const icon = brandAssetUrl(item.icon_path);
  const title = kind === "client" ? (item as ClientCase).name : (item as Product).name;
  const eyebrow = kind === "client" ? (item as ClientCase).client_name : t("product");
  const description = pickI18n(item.description_i18n, locale);
  const listHref = kind === "client" ? "/clients" : "/products";

  const linkText = (l: OutboundLink): string => {
    if (l.label) return l.label;
    if (l.type === "play") return t("getOnPlay");
    if (l.type === "app_store")
      return l.status === "coming_soon" ? t("appStoreSoon") : t("getOnAppStore");
    if (l.type === "website") return t("visitWebsite");
    return t("visit");
  };

  return (
    <div className="page detail">
      <Link href={listHref} className="detail__back">
        ← {kind === "client" ? t("backClients") : t("backProducts")}
      </Link>

      <header className="detail__hero">
        <div className="detail__icon">
          {icon ? (
            <Image src={icon} alt={`${title} logo`} width={112} height={112} priority />
          ) : (
            <span aria-hidden>{title.slice(0, 1)}</span>
          )}
        </div>
        <div className="detail__heading">
          <p className="eyebrow">{eyebrow}</p>
          <h1>{title}</h1>
          {showcase.tagline ? <p className="detail__tagline">{showcase.tagline}</p> : null}
          {description ? <p className="detail__lead">{description}</p> : null}
          {links.length > 0 ? (
            <div className="detail__actions">
              {links.map((link, i) => {
                const text = linkText(link);
                if (link.url && link.status !== "coming_soon") {
                  return (
                    <a
                      key={`${link.type}-${i}`}
                      href={link.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={i === 0 ? "btn btn-primary" : "btn btn-ghost"}
                      data-cta={`${kind}-${item.slug}-${link.type}`}
                    >
                      {text}
                    </a>
                  );
                }
                return (
                  <span key={`${link.type}-${i}`} className="content-row__badge">
                    {text}
                  </span>
                );
              })}
            </div>
          ) : null}
        </div>
      </header>

      {showcase.screens.length > 0 ? (
        <section className="detail__section" aria-labelledby="d-gallery">
          <h2 id="d-gallery">{t("gallery")}</h2>
          <ul className="detail__gallery">
            {showcase.screens.map((src, i) => (
              <li key={src}>
                <Image
                  src={src}
                  alt={`${title} — ${t("screenshot")} ${i + 1}`}
                  width={540}
                  height={1080}
                  sizes="(max-width: 700px) 70vw, 260px"
                />
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <section className="detail__section" aria-labelledby="d-features">
        <h2 id="d-features">{t("features")}</h2>
        <ul className="detail__features">
          {showcase.features.map((f) => (
            <li key={f.title}>
              <h3>{f.title}</h3>
              <p>{f.body}</p>
            </li>
          ))}
        </ul>
      </section>

      <section className="detail__section" aria-labelledby="d-timeline">
        <h2 id="d-timeline">{t("timeline")}</h2>
        <ol className="detail__timeline">
          {showcase.timeline.map((s) => (
            <li key={s.label}>
              <span className="detail__step">{s.label}</span>
              <div>
                <h3>{s.title}</h3>
                <p>{s.body}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      <section className="detail__cta">
        <h2>{kind === "client" ? t("ctaClientTitle") : t("ctaProductTitle")}</h2>
        <p>{t("ctaBody")}</p>
        <Link href="/contact" className="btn btn-primary" data-cta={`detail-${item.slug}-contact`}>
          {t("ctaButton")}
        </Link>
      </section>
    </div>
  );
}
