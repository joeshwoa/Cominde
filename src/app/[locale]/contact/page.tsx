import { getTranslations, setRequestLocale } from "next-intl/server";
import type { Metadata } from "next";
import { ContactForm } from "@/components/contact/ContactForm";
import { buildPageMetadata } from "@/lib/seo";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  return buildPageMetadata(locale, "contact");
}

export default async function ContactPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("contact");

  return (
    <div className="page page--atmospheric">
      <div className="contact-layout">
        <header className="page-header">
          <p className="eyebrow">{t("title")}</p>
          <h1>{t("title")}</h1>
          <p>{t("lead")}</p>
        </header>
        <ContactForm />
      </div>
    </div>
  );
}
