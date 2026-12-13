import { getTranslations, setRequestLocale } from "next-intl/server";
import type { Metadata } from "next";
import { ProductCard } from "@/components/content/ProductCard";
import { InfiniteMarquee } from "@/components/content/InfiniteMarquee";
import { ProductMarqueeTiles } from "@/components/content/MarqueeTiles";
import { getPublishedProducts } from "@/lib/content";
import { buildPageMetadata } from "@/lib/seo";

export const revalidate = 60;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  return buildPageMetadata(locale, "products");
}

export default async function ProductsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("products");
  const products = await getPublishedProducts();

  return (
    <div className="page page--bleed">
      <header className="page-header page-header--inset">
        <p className="eyebrow">{t("title")}</p>
        <h1>{t("title")}</h1>
        <p>{t("lead")}</p>
      </header>

      {products.length === 0 ? (
        <p className="muted page-header--inset">{t("empty")}</p>
      ) : (
        <>
          <div className="page-marquee">
            <InfiniteMarquee label={t("title")} speed={40}>
              <ProductMarqueeTiles
                products={products}
                locale={locale}
                visitLabel={t("visit")}
                comingSoonLabel={t("comingSoon")}
              />
            </InfiniteMarquee>
          </div>
          <div className="content-list page-header--inset">
            {products.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                locale={locale}
                labels={{
                  play: t("play"),
                  website: t("website"),
                  appStore: t("appStore"),
                  appStoreComingSoon: t("appStoreComingSoon"),
                  visit: t("visit"),
                  comingSoon: t("comingSoon"),
                }}
              />
            ))}
          </div>
        </>
      )}
    </div>
  );
}
