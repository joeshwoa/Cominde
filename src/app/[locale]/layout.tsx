import type { Metadata } from "next";
import { Syne, Manrope } from "next/font/google";
import { NextIntlClientProvider } from "next-intl";
import { getMessages, getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { SmoothScroll } from "@/components/motion/SmoothScroll";
import { AnalyticsTracker } from "@/components/analytics/AnalyticsTracker";
import { OrganizationJsonLd } from "@/components/seo/OrganizationJsonLd";
import { isRtl, locales, routing, type Locale } from "@/i18n/routing";
import { SITE_NAME, SITE_URL } from "@/lib/site";
import "../globals.css";

const syne = Syne({
  subsets: ["latin"],
  variable: "--font-syne",
  display: "swap",
});

const manrope = Manrope({
  subsets: ["latin"],
  variable: "--font-manrope",
  display: "swap",
});

export function generateStaticParams() {
  return locales.map((locale) => ({ locale }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "meta" });

  return {
    metadataBase: new URL(SITE_URL),
    title: {
      default: t("title"),
      template: `%s · ${t("siteName")}`,
    },
    description: t("description"),
    applicationName: SITE_NAME,
    icons: {
      icon: [{ url: "/favicon.png" }, { url: "/brand/cominde-mark.png" }],
      apple: "/brand/cominde-mark.png",
    },
    robots: {
      index: true,
      follow: true,
      googleBot: {
        index: true,
        follow: true,
        "max-image-preview": "large",
        "max-snippet": -1,
        "max-video-preview": -1,
      },
    },
    other: {
      "google-adsense-account": "ca-pub-1777771493268575",
    },
  };
}

export default async function LocaleLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;

  if (!routing.locales.includes(locale as Locale)) {
    notFound();
  }

  setRequestLocale(locale);
  const messages = await getMessages();
  const skipLabel = (await getTranslations({ locale, namespace: "detail" }))("skip");
  const dir = isRtl(locale) ? "rtl" : "ltr";

  return (
    <html lang={locale} dir={dir} className={`${syne.variable} ${manrope.variable}`}>
      <head>
        {/* AdSense ownership / crawler expects head snippet (not only afterInteractive). */}
        <script
          async
          src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-1777771493268575"
          crossOrigin="anonymous"
        />
      </head>
      <body>
        <NextIntlClientProvider messages={messages}>
          <OrganizationJsonLd />
          <SmoothScroll>
            <a href="#main" className="skip-link">{skipLabel}</a>
            <SiteHeader />
            <main id="main" tabIndex={-1}>{children}</main>
            <SiteFooter />
          </SmoothScroll>
          <AnalyticsTracker />
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
