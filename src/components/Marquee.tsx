import { useEffect, useRef } from "react";
import { gsap, EASE, canHover, prefersReduced } from "../lib/gsap";

const ITEMS = ["611marco", "developer", "designer", "web", "product", "brand", "sound"];

function Group() {
  return (
    <div className="flex shrink-0 items-center" aria-hidden="true">
      {ITEMS.map((item) => (
        <span key={item} className="flex shrink-0 items-center">
          <span className="whitespace-nowrap px-[clamp(10px,1.4vw,26px)] text-[clamp(20px,2.7vw,50px)] font-medium uppercase leading-[1] tracking-[-0.035em]">
            {item}
          </span>
          <span className="inline-block h-[clamp(6px,0.6vw,11px)] w-[clamp(6px,0.6vw,11px)] rotate-45 bg-flare" />
        </span>
      ))}
    </div>
  );
}

export default function Marquee() {
  const track = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const wrap = track.current?.parentElement;
    if (!track.current || !wrap) return;
    const ctx = gsap.context(() => {
      const tw = gsap.to(track.current, {
        xPercent: -50,
        duration: 46,
        ease: "none",
        repeat: -1,
      });
      if (prefersReduced()) tw.pause();
      if (canHover()) {
        const slow = (v: number) => gsap.to(tw, { timeScale: v, duration: 0.7, ease: EASE });
        wrap.addEventListener("mouseenter", () => slow(0.15));
        wrap.addEventListener("mouseleave", () => slow(1));
      }
    }, track);
    return () => ctx.revert();
  }, []);

  return (
    <div
      data-header-theme="light"
      className="overflow-hidden border-y border-black/15 bg-paper py-[clamp(10px,1.3vw,20px)]"
    >
      <div ref={track} className="marquee-track">
        <Group />
        <Group />
      </div>
    </div>
  );
}
