import { getTranslations, setRequestLocale } from "next-intl/server";
import type { Metadata } from "next";
import { Link } from "@/i18n/navigation";
import { buildPageMetadata } from "@/lib/seo";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  return buildPageMetadata(locale, "about");
}

export default async function AboutPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("about");
  const th = await getTranslations("home");
  const services = t.raw("services") as string[];

  return (
    <div className="page page--atmospheric">
      <header className="page-header">
        <p className="eyebrow">{t("title")}</p>
        <h1>{t("title")}</h1>
        <p>{t("lead")}</p>
      </header>
      <div className="stack about-grid">
        <p className="about-body">{t("body")}</p>
        <div className="about-services">
          <h2 className="eyebrow">{t("servicesTitle")}</h2>
          <ul className="services">
            {services.map((item) => (
              <li key={item}>
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>
        <div className="page-cta-band">
          <h2>{th("chapterCtaBody")}</h2>
          <Link href="/contact" className="btn btn-primary">
            {th("cta")}
          </Link>
        </div>
      </div>
    </div>
  );
}
