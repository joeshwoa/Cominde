"use client";

import { useEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useLocale, useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import type { ClientCase, Product } from "@/lib/types";
import { InfiniteMarquee } from "@/components/content/InfiniteMarquee";
import {
  ClientMarqueeTiles,
  ProductMarqueeTiles,
} from "@/components/content/MarqueeTiles";
import { HeroCanvas, type SceneProgress } from "./HeroCanvas";

gsap.registerPlugin(ScrollTrigger);

export function HomeExperience({
  products,
  clients,
}: {
  products: Product[];
  clients: ClientCase[];
}) {
  const t = useTranslations("home");
  const tp = useTranslations("products");
  const tc = useTranslations("clients");
  const locale = useLocale();
  const root = useRef<HTMLDivElement>(null);
  const progress = useRef<SceneProgress>({
    scroll: 0,
    chapter: 0,
    pointer: { x: 0, y: 0 },
    hover: 0,
  });

  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const el = root.current;
    if (!el) return;

    const ctx = gsap.context(() => {
      const chapters = gsap.utils.toArray<HTMLElement>("[data-chapter]");

      ScrollTrigger.create({
        trigger: el,
        start: "top top",
        end: "bottom bottom",
        onUpdate: (self) => {
          progress.current.scroll = self.progress;
        },
      });

      chapters.forEach((chapter, index) => {
        ScrollTrigger.create({
          trigger: chapter,
          start: "top center",
          end: "bottom center",
          onEnter: () => {
            progress.current.chapter = index;
          },
          onEnterBack: () => {
            progress.current.chapter = index;
          },
        });

        const inner = chapter.querySelectorAll(".chapter-reveal");
        if (!inner.length) return;

        gsap.fromTo(
          inner,
          {
            y: reduced ? 0 : 48,
            opacity: 0,
            filter: reduced ? "none" : "blur(8px)",
          },
          {
            y: 0,
            opacity: 1,
            filter: "blur(0px)",
            duration: reduced ? 0.01 : 1.05,
            stagger: reduced ? 0 : 0.1,
            ease: "power3.out",
            scrollTrigger: {
              trigger: chapter,
              start: "top 78%",
              toggleActions: "play none none reverse",
            },
          },
        );
      });

      gsap.fromTo(
        ".hero-copy > *",
        {
          y: reduced ? 0 : 36,
          opacity: 0,
          clipPath: reduced
            ? "none"
            : "polygon(0 120%, 100% 120%, 100% 120%, 0 120%)",
        },
        {
          y: 0,
          opacity: 1,
          clipPath: "polygon(0 0%, 100% 0%, 100% 100%, 0 100%)",
          duration: reduced ? 0.01 : 1.15,
          stagger: 0.12,
          ease: "power3.out",
          delay: 0.12,
        },
      );

      gsap.to(".hero-scroll-hint", {
        opacity: 0,
        y: 12,
        ease: "none",
        scrollTrigger: {
          trigger: el,
          start: "top top",
          end: "+=40%",
          scrub: true,
        },
      });
    }, root);

    return () => ctx.revert();
  }, []);

  return (
    <div ref={root} className="home">
      <div className="home-stage" aria-hidden>
        <HeroCanvas progress={progress} />
        <div className="home-stage__veil" />
        <div className="home-stage__noise" />
      </div>

      <div className="home-story">
        <section className="hero" data-chapter="hero">
          <div className="hero-copy">
            <p className="hero-brand">{t("brand")}</p>
            <h1>{t("headline")}</h1>
            <p className="hero-sub">{t("subline")}</p>
            <div className="hero-actions">
              <Link
                href="/contact"
                className="btn btn-primary"
                data-cta="hero-start"
              >
                {t("cta")}
              </Link>
              <Link href="/products" className="btn btn-ghost">
                {t("viewProducts")}
              </Link>
            </div>
          </div>
          <p className="hero-scroll-hint">{t("scrollHint")}</p>
        </section>

        <section className="chapter chapter--about" data-chapter="about">
          <div className="chapter__inner">
            <p className="eyebrow chapter-reveal">{t("chapterAbout")}</p>
            <h2 className="chapter-reveal">{t("chapterAboutBody")}</h2>
            <Link href="/about" className="text-link chapter-reveal">
              {t("chapterAbout")} →
            </Link>
          </div>
        </section>

        <section className="chapter chapter--rail" data-chapter="products">
          <div className="chapter__inner chapter__inner--wide">
            <div className="chapter__head">
              <div>
                <p className="eyebrow chapter-reveal">{t("chapterProducts")}</p>
                <h2 className="chapter-reveal">{t("chapterProductsBody")}</h2>
              </div>
              <Link
                href="/products"
                className="btn btn-ghost chapter-reveal"
                data-cta="home-products"
              >
                {t("viewProducts")}
              </Link>
            </div>
            {products.length > 0 ? (
              <div className="chapter-reveal">
                <InfiniteMarquee label={t("chapterProducts")} speed={42}>
                  <ProductMarqueeTiles
                    products={products}
                    locale={locale}
                    visitLabel={tp("visit")}
                    comingSoonLabel={tp("comingSoon")}
                  />
                </InfiniteMarquee>
              </div>
            ) : (
              <p className="muted chapter-reveal">{tp("empty")}</p>
            )}
          </div>
        </section>

        <section className="chapter chapter--rail" data-chapter="clients">
          <div className="chapter__inner chapter__inner--wide">
            <div className="chapter__head">
              <div>
                <p className="eyebrow chapter-reveal">{t("chapterClients")}</p>
                <h2 className="chapter-reveal">{t("chapterClientsBody")}</h2>
              </div>
              <Link
                href="/clients"
                className="btn btn-ghost chapter-reveal"
                data-cta="home-clients"
              >
                {t("viewClients")}
              </Link>
            </div>
            {clients.length > 0 ? (
              <div className="chapter-reveal">
                <InfiniteMarquee
                  label={t("chapterClients")}
                  speed={36}
                  reverse
                >
                  <ClientMarqueeTiles
                    clients={clients}
                    locale={locale}
                    visitLabel={tc("visit")}
                    internalLabel={tc("internal")}
                  />
                </InfiniteMarquee>
              </div>
            ) : (
              <p className="muted chapter-reveal">{tc("empty")}</p>
            )}
          </div>
        </section>

        <section className="chapter chapter--cta" data-chapter="cta">
          <div className="chapter__inner">
            <p className="eyebrow chapter-reveal">{t("chapterCta")}</p>
            <h2 className="chapter-reveal">{t("chapterCtaBody")}</h2>
            <Link
              href="/contact"
              className="btn btn-primary chapter-reveal"
              data-cta="home-contact"
            >
              {t("cta")}
            </Link>
          </div>
        </section>
      </div>
    </div>
  );
}
