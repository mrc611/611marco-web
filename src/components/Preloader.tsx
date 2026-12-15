import { useEffect, useRef } from "react";
import { gsap, EASE, prefersReduced } from "../lib/gsap";

export default function Preloader({ onDone }: { onDone: () => void }) {
  const root = useRef<HTMLDivElement>(null);
  const counter = useRef<HTMLSpanElement>(null);
  const bar = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (prefersReduced()) {
      gsap.set(root.current, { display: "none" });
      onDone();
      return;
    }
    const ctx = gsap.context(() => {
      const state = { v: 0 };
      const tl = gsap.timeline();
      tl.to(state, {
        v: 100,
        duration: 1.15,
        ease: "power2.inOut",
        onUpdate: () => {
          if (counter.current)
            counter.current.textContent = String(Math.round(state.v)).padStart(3, "0");
        },
      })
        .fromTo(
          bar.current,
          { scaleX: 0 },
          { scaleX: 1, duration: 1.15, ease: "power2.inOut" },
          0
        )
        .to(root.current, { yPercent: -101, duration: 1, ease: EASE, delay: 0.12 })
        .add(() => onDone(), "-=1.05")
        .call(() => {
          gsap.set(root.current, { display: "none" });
        });
    }, root);
    return () => ctx.revert();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div
      ref={root}
      className="fixed inset-0 z-[100] flex flex-col justify-between bg-ink text-paper gut pt-[1.4rem] pb-[1.4rem]"
      aria-hidden="true"
    >
      <div className="flex items-start justify-between">
        <span className="label opacity-70">Mark Azhusin — 611marco</span>
        <span className="label opacity-70">Portfolio / 2026</span>
      </div>

      <div className="flex items-end justify-between gap-6">
        <span
          ref={counter}
          className="num leading-[0.8] tracking-[-0.06em]"
          style={{ fontSize: "clamp(64px, 16vw, 260px)" }}
        >
          000
        </span>
        <span className="label mb-[0.6rem] opacity-70">loading</span>
      </div>

      <div className="absolute inset-x-0 bottom-0 h-[2px] bg-white/10">
        <div ref={bar} className="h-full w-full origin-left scale-x-0 bg-flare" />
      </div>
    </div>
  );
}
