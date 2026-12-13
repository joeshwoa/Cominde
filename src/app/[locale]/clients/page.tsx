import { getTranslations, setRequestLocale } from "next-intl/server";
import type { Metadata } from "next";
import { ClientCard } from "@/components/content/ClientCard";
import { InfiniteMarquee } from "@/components/content/InfiniteMarquee";
import { ClientMarqueeTiles } from "@/components/content/MarqueeTiles";
import { getPublishedClients } from "@/lib/content";
import { buildPageMetadata } from "@/lib/seo";

export const revalidate = 60;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  return buildPageMetadata(locale, "clients");
}

export default async function ClientsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("clients");
  const clients = await getPublishedClients();

  return (
    <div className="page page--bleed">
      <header className="page-header page-header--inset">
        <p className="eyebrow">{t("title")}</p>
        <h1>{t("title")}</h1>
        <p>{t("lead")}</p>
      </header>

      {clients.length === 0 ? (
        <p className="muted page-header--inset">{t("empty")}</p>
      ) : (
        <>
          <div className="page-marquee">
            <InfiniteMarquee label={t("title")} speed={34} reverse>
              <ClientMarqueeTiles
                clients={clients}
                locale={locale}
                visitLabel={t("visit")}
                internalLabel={t("internal")}
              />
            </InfiniteMarquee>
          </div>
          <div className="content-list page-header--inset">
            {clients.map((client) => (
              <ClientCard
                key={client.id}
                client={client}
                locale={locale}
                labels={{
                  play: t("play"),
                  website: t("website"),
                  appStore: t("appStore"),
                  appStoreComingSoon: t("appStoreComingSoon"),
                  visit: t("visit"),
                  internal: t("internal"),
                }}
              />
            ))}
          </div>
        </>
      )}
    </div>
  );
}
