import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { setRequestLocale } from "next-intl/server";
import { DetailPage } from "@/components/content/DetailPage";
import { getPublishedProducts } from "@/lib/content";
import { buildDetailMetadata, DetailJsonLd } from "@/lib/seo-detail";
import { locales } from "@/i18n/routing";

export const revalidate = 60;
export const dynamicParams = true;

export async function generateStaticParams() {
  const products = await getPublishedProducts();
  return locales.flatMap((locale) => products.map((p) => ({ locale, slug: p.slug })));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}): Promise<Metadata> {
  const { locale, slug } = await params;
  const item = (await getPublishedProducts()).find((p) => p.slug === slug);
  if (!item) return { title: "Not found", robots: { index: false } };
  return buildDetailMetadata(locale, "product", item);
}

export default async function ProductDetail({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { locale, slug } = await params;
  setRequestLocale(locale);
  const item = (await getPublishedProducts()).find((p) => p.slug === slug);
  if (!item) notFound();
  return (
    <>
      <DetailJsonLd kind="product" item={item} locale={locale} />
      <DetailPage kind="product" item={item} locale={locale} />
    </>
  );
}
