import { getTranslations, setRequestLocale } from "next-intl/server";
import type { Metadata } from "next";
import { buildPageMetadata } from "@/lib/seo";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  return buildPageMetadata(locale, "privacy");
}

export default async function PrivacyPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("privacy");
  const sections = t.raw("sections") as { heading: string; body: string }[];

  return (
    <div className="page page--atmospheric">
      <header className="page-header">
        <p className="eyebrow">Cominde</p>
        <h1>{t("title")}</h1>
        <p>{t("lead")}</p>
        <p>{t("updated")}</p>
      </header>
      <div className="stack legal">
        {sections.map((section) => (
          <section key={section.heading}>
            <h2>{section.heading}</h2>
            <p className="about-body">{section.body}</p>
          </section>
        ))}
      </div>
    </div>
  );
}
