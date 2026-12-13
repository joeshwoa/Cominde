import { setRequestLocale } from "next-intl/server";
import type { Metadata } from "next";
import { HomeExperience } from "@/components/home/HomeExperience";
import { getPublishedClients, getPublishedProducts } from "@/lib/content";
import { buildPageMetadata } from "@/lib/seo";

export const revalidate = 60;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  return buildPageMetadata(locale, "home");
}

export default async function HomePage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  const [products, clients] = await Promise.all([
    getPublishedProducts(),
    getPublishedClients(),
  ]);

  return <HomeExperience products={products} clients={clients} />;
}
