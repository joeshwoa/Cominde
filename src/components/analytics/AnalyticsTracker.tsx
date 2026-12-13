"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { useLocale } from "next-intl";

function getOrCreateSessionId(): string {
  const key = "cominde_sid";
  let id = localStorage.getItem(key);
  if (!id) {
    id = crypto.randomUUID();
    localStorage.setItem(key, id);
  }
  return id;
}

async function send(payload: Record<string, unknown>) {
  try {
    await fetch("/api/analytics", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      keepalive: true,
    });
  } catch {
    // ignore network errors
  }
}

export function AnalyticsTracker() {
  const pathname = usePathname();
  const locale = useLocale();
  const sessionId = useRef<string | null>(null);
  const startedAt = useRef<number>(Date.now());
  const depths = useRef(new Set<number>());

  useEffect(() => {
    sessionId.current = getOrCreateSessionId();
    startedAt.current = Date.now();

    send({
      kind: "session_start",
      sessionId: sessionId.current,
      locale,
      landingPath: pathname,
      referrer: document.referrer || null,
      device: /Mobi|Android/i.test(navigator.userAgent) ? "mobile" : "desktop",
    });

    const heartbeat = window.setInterval(() => {
      if (!sessionId.current) return;
      send({
        kind: "heartbeat",
        sessionId: sessionId.current,
        durationMs: Date.now() - startedAt.current,
        path: pathname,
      });
    }, 15000);

    return () => window.clearInterval(heartbeat);
    // Session bootstrap once per mount; pageviews tracked in the effect below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!sessionId.current) sessionId.current = getOrCreateSessionId();
    depths.current = new Set();

    send({
      kind: "event",
      sessionId: sessionId.current,
      type: "pageview",
      path: pathname,
      meta: { locale },
    });

    const onScroll = () => {
      const doc = document.documentElement;
      const max = doc.scrollHeight - window.innerHeight;
      if (max <= 0) return;
      const pct = Math.round((window.scrollY / max) * 100);
      for (const milestone of [25, 50, 75, 100]) {
        if (pct >= milestone && !depths.current.has(milestone)) {
          depths.current.add(milestone);
          send({
            kind: "event",
            sessionId: sessionId.current,
            type: "scroll_depth",
            path: pathname,
            meta: { depth: milestone },
          });
        }
      }
    };

    const onClick = (e: MouseEvent) => {
      const target = (e.target as HTMLElement | null)?.closest(
        "a,button,[data-cta]",
      ) as HTMLElement | null;
      if (!target || !sessionId.current) return;

      const cta = target.getAttribute("data-cta");
      const href = target.getAttribute("href");
      const isOutbound =
        href?.startsWith("http") && !href.includes("cominde.org");

      if (cta) {
        send({
          kind: "event",
          sessionId: sessionId.current,
          type: "cta",
          path: pathname,
          meta: { cta, href },
        });
      } else if (isOutbound) {
        send({
          kind: "event",
          sessionId: sessionId.current,
          type: "outbound",
          path: pathname,
          meta: { href },
        });
      } else if (target.tagName === "A" || target.tagName === "BUTTON") {
        send({
          kind: "event",
          sessionId: sessionId.current,
          type: "click",
          path: pathname,
          meta: {
            label: target.textContent?.trim().slice(0, 80),
            href,
          },
        });
      }
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    document.addEventListener("click", onClick);
    onScroll();

    return () => {
      window.removeEventListener("scroll", onScroll);
      document.removeEventListener("click", onClick);
    };
  }, [pathname, locale]);

  return null;
}
