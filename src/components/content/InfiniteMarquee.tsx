"use client";

import { ReactNode, useEffect, useRef } from "react";
import clsx from "clsx";

type InfiniteMarqueeProps = {
  children: ReactNode;
  label: string;
  speed?: number;
  reverse?: boolean;
  className?: string;
};

export function InfiniteMarquee({
  children,
  label,
  speed = 38,
  reverse = false,
  className,
}: InfiniteMarqueeProps) {
  const trackRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const track = trackRef.current;
    if (!track || reduced) return;

    let raf = 0;
    let x = 0;
    let paused = false;
    const dir = reverse ? 1 : -1;
    const pxPerSecond = speed;

    const loop = (prev: number) => (now: number) => {
      const dt = Math.min((now - prev) / 1000, 0.05);
      if (!paused) {
        x += dir * pxPerSecond * dt;
        const half = track.scrollWidth / 2;
        if (half > 0) {
          if (x <= -half) x += half;
          if (x >= 0) x -= half;
        }
        track.style.transform = `translate3d(${x}px,0,0)`;
      }
      raf = requestAnimationFrame(loop(now));
    };

    raf = requestAnimationFrame(loop(performance.now()));

    const enter = () => {
      paused = true;
    };
    const leave = () => {
      paused = false;
    };
    const down = () => {
      paused = true;
    };
    const up = () => {
      paused = false;
    };

    track.addEventListener("pointerenter", enter);
    track.addEventListener("pointerleave", leave);
    track.addEventListener("pointerdown", down);
    track.addEventListener("pointerup", up);
    track.addEventListener("pointercancel", up);

    return () => {
      cancelAnimationFrame(raf);
      track.removeEventListener("pointerenter", enter);
      track.removeEventListener("pointerleave", leave);
      track.removeEventListener("pointerdown", down);
      track.removeEventListener("pointerup", up);
      track.removeEventListener("pointercancel", up);
    };
  }, [reverse, speed]);

  return (
    <div
      className={clsx("marquee", className)}
      role="region"
      aria-label={label}
    >
      <div className="marquee__fade marquee__fade--start" aria-hidden />
      <div className="marquee__fade marquee__fade--end" aria-hidden />
      <div className="marquee__viewport">
        <div ref={trackRef} className="marquee__track">
          <div className="marquee__group">{children}</div>
          <div className="marquee__group" aria-hidden>
            {children}
          </div>
        </div>
      </div>
    </div>
  );
}
