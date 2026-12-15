"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { useLocale, useTranslations } from "next-intl";
import { Link, usePathname, useRouter } from "@/i18n/navigation";
import { locales, type Locale } from "@/i18n/routing";
import clsx from "clsx";

const localeLabels: Record<Locale, string> = {
  en: "EN",
  ar: "ع",
  fr: "FR",
  es: "ES",
  de: "DE",
  pt: "PT",
  zh: "中文",
};

export function SiteHeader() {
  const t = useTranslations("nav");
  const td = useTranslations("detail");
  const locale = useLocale();
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    const mq = window.matchMedia("(min-width: 960px)");
    const onMq = () => {
      if (mq.matches) setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    mq.addEventListener("change", onMq);
    document.documentElement.classList.add("nav-open");
    return () => {
      document.removeEventListener("keydown", onKey);
      mq.removeEventListener("change", onMq);
      document.documentElement.classList.remove("nav-open");
    };
  }, [open]);

  const links = [
    { href: "/" as const, label: t("home") },
    { href: "/about" as const, label: t("about") },
    { href: "/products" as const, label: t("products") },
    { href: "/clients" as const, label: t("clients") },
    { href: "/contact" as const, label: t("contact") },
  ];

  return (
    <header className="site-header">
      <div className="site-header__inner">
        <Link href="/" className="site-logo" aria-label="Cominde">
          <Image
            src="/brand/cominde-mark.png"
            alt="Cominde"
            width={34}
            height={34}
            priority
          />
          <span>Cominde</span>
        </Link>

        <nav className="site-nav" aria-label="Primary">
          {links.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              aria-current={(link.href === "/" ? pathname === "/" : pathname.startsWith(link.href)) ? "page" : undefined}
              className={clsx(
                "site-nav__link",
                (link.href === "/" ? pathname === "/" : pathname.startsWith(link.href)) && "is-active",
              )}
            >
              {link.label}
            </Link>
          ))}
        </nav>

        <div className="site-header__actions">
          <label className="locale-select">
            <span className="sr-only">{td("language")}</span>
            <select
              value={locale}
              onChange={(e) => {
                const next = e.target.value as Locale;
                router.replace(pathname, { locale: next });
              }}
            >
              {locales.map((l) => (
                <option key={l} value={l}>
                  {localeLabels[l]}
                </option>
              ))}
            </select>
          </label>

          <Link href="/contact" className="btn btn-nav">
            {t("contact")}
          </Link>

          <button
            type="button"
            className="nav-toggle"
            aria-expanded={open}
            aria-controls="mobile-nav"
            onClick={() => setOpen((v) => !v)}
          >
            <span />
            <span />
          </button>
        </div>
      </div>

      <div
        id="mobile-nav"
        className={clsx("mobile-nav", open && "is-open")}
        hidden={!open}
      >
        {links.map((link) => (
          <Link
            key={link.href}
            href={link.href}
            onClick={() => setOpen(false)}
          >
            {link.label}
          </Link>
        ))}
      </div>
    </header>
  );
}
