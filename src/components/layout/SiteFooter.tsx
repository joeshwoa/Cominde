"use client";

import { useTranslations } from "next-intl";
import Image from "next/image";
import { Link } from "@/i18n/navigation";

export function SiteFooter() {
  const t = useTranslations("footer");
  const tn = useTranslations("nav");
  const year = new Date().getFullYear();

  return (
    <footer className="site-footer">
      <div className="site-footer__inner">
        <div className="site-footer__brand">
          <Image
            src="/brand/cominde-mark.png"
            alt="Cominde"
            width={44}
            height={44}
          />
          <div>
            <p className="site-footer__name">Cominde</p>
            <p className="site-footer__tagline">{t("tagline")}</p>
          </div>
        </div>
        <div className="site-footer__meta">
          <a className="site-footer__email" href={`mailto:${t("email")}`}>
            {t("email")}
          </a>
          <nav className="site-footer__links" aria-label="Footer">
            <Link href="/about">{tn("about")}</Link>
            <Link href="/products">{tn("products")}</Link>
            <Link href="/clients">{tn("clients")}</Link>
            <Link href="/contact">{tn("contact")}</Link>
            <Link href="/privacy">{t("privacy")}</Link>
          </nav>
          <p className="site-footer__rights">
            © {year} Cominde. {t("rights")}
          </p>
        </div>
      </div>
    </footer>
  );
}
