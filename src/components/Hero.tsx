import { useEffect, useRef } from "react";
import { gsap, EASE, prefersReduced } from "../lib/gsap";
import { SERVICES } from "../data";

export default function Hero({ started }: { started: boolean }) {
  const root = useRef<HTMLElement>(null);

  useEffect(() => {
    if (!started) return;
    const ctx = gsap.context(() => {
      if (prefersReduced()) return;
      const tl = gsap.timeline({ defaults: { ease: EASE } });
      tl.from("[data-topbar]", { opacity: 0, duration: 0.9 })
        .from("[data-line]", { yPercent: 122, duration: 1.25, stagger: 0.1 }, 0.05)
        .from("[data-alias]", { yPercent: 55, opacity: 0, duration: 1 }, "-=0.8")
        .from("[data-role]", { y: 14, opacity: 0, duration: 0.9 }, "-=0.72")
        .from("[data-rail] > *", { y: 24, opacity: 0, duration: 0.9, stagger: 0.09 }, "-=0.78")
        .from(
          "[data-cell]",
          { yPercent: 45, opacity: 0, duration: 0.95, stagger: 0.05 },
          "-=0.85"
        );
    }, root);
    return () => ctx.revert();
  }, [started]);

  return (
    <section
      ref={root}
      id="top"
      data-header-theme="light"
      className="relative flex min-h-[100svh] flex-col justify-between pt-[3.4rem]"
    >
      {/* meta bar */}
      <div
        data-topbar
        className="gut flex items-center justify-between gap-4 border-b border-black/15 py-[0.7rem]"
      >
        <span className="label opacity-60">01 — Introduction</span>
        <span className="label hidden opacity-60 sm:inline">
          developer · designer · sound
        </span>
        <span className="label opacity-60">Portfolio / 2026</span>
      </div>

      {/* headline block */}
      <div className="gut flex flex-1 items-center py-[clamp(18px,3.5vh,56px)]">
        <div className="grid w-full grid-cols-12 gap-x-[clamp(12px,1.6vw,28px)] gap-y-[clamp(24px,4vh,48px)]">
          <div className="col-span-12 lg:col-span-9">
            <h1 className="display" aria-label="Mark Azhusin">
              <span className="block overflow-hidden">
                <span data-line className="block">
                  Mark
                </span>
              </span>
              <span className="block overflow-hidden">
                <span data-line className="block">
                  Azhusin
                </span>
              </span>
            </h1>

            <p
              data-alias
              className="mt-[clamp(16px,2.4vw,40px)] text-[clamp(22px,3.1vw,56px)] font-medium leading-[1.05] tracking-[-0.035em]"
            >
              или можно –{" "}
              <span className="mono border border-black/35 px-[0.4em] py-[0.06em] align-[0.06em] text-[0.44em] tracking-[0.04em]">
                611marco
              </span>
            </p>

            <p
              data-role
              className="mono mt-[clamp(16px,2vw,30px)] max-w-[46ch] border-t border-black/15 pt-[0.9rem] text-[clamp(13px,1.02rem,18px)] leading-[1.5] tracking-[0.01em] opacity-70"
            >
              developer, designer (web, product, brand, sound)
            </p>
          </div>

          <div data-rail className="col-span-12 flex flex-col gap-[1.1rem] lg:col-span-3 lg:pt-[0.4rem]">
            <div className="flex items-center gap-[0.5rem]">
              <span className="inline-block h-[7px] w-[7px] animate-pulse bg-flare" />
              <span className="label">Свободен для проектов — 2026</span>
            </div>

            <p className="copy max-w-[36ch] opacity-75">
              Проектирую и собираю цифровые вещи целиком: интерфейс, продукт,
              айдентика и звук. От первого эскиза и дизайн-системы до
              продакшен-фронтенда и мастеринга трека.
            </p>

            <div className="label flex flex-col gap-[0.3rem] opacity-50">
              <span>Based in Berlin</span>
              <span>Working worldwide</span>
              <span>RU / EN</span>
            </div>
          </div>
        </div>
      </div>

      {/* services strip */}
      <div className="gut pb-[clamp(14px,2vw,28px)]">
        <div className="grid grid-cols-3 border-t border-black/15 lg:grid-cols-6">
          {SERVICES.map((s) => (
            <div
              key={s.n}
              data-cell
              className="group relative flex flex-col justify-between gap-[0.9rem] border-b border-r border-black/15 p-[clamp(10px,1.2vw,20px)] transition-colors duration-500 ease-pk hover:bg-ink hover:text-paper"
            >
              <span className="label opacity-45 transition-opacity duration-500 group-hover:opacity-70">
                {s.n}
              </span>
              <div>
                <span className="block text-[clamp(17px,1.5vw,28px)] font-medium leading-[1] tracking-[-0.03em]">
                  {s.name}
                </span>
                <span className="label mt-[0.4rem] block opacity-45 transition-opacity duration-500 group-hover:opacity-70">
                  {s.ru}
                </span>
              </div>
              <span className="absolute right-[clamp(8px,0.9vw,14px)] top-[clamp(8px,0.9vw,14px)] translate-x-[-6px] opacity-0 transition-all duration-500 ease-pk group-hover:translate-x-0 group-hover:opacity-100">
                <svg width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden="true">
                  <path d="M2 10 10 2M4 2h6v6" stroke="currentColor" strokeWidth="1.4" />
                </svg>
              </span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
