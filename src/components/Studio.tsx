import { useEffect, useRef } from "react";
import { gsap, EASE, prefersReduced } from "../lib/gsap";
import { STUDIO_IMAGE } from "../data";

function Odometer({ from, to, pad, className = "" }: { from: number; to: number; pad: number; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const fmt = (v: number) => String(Math.round(v)).padStart(pad, "0");

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (prefersReduced()) {
      el.textContent = fmt(to);
      return;
    }
    const o = { v: from };
    const tw = gsap.to(o, {
      v: to,
      duration: 1.7,
      ease: "power3.out",
      onUpdate: () => {
        el.textContent = fmt(o.v);
      },
      scrollTrigger: { trigger: el, start: "top 90%", once: true },
    });
    return () => {
      tw.scrollTrigger?.kill();
      tw.kill();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <span ref={ref} className={className}>
      {fmt(from)}
    </span>
  );
}

const PRACTICE = [
  { n: "01", label: "Исследование и прототип" },
  { n: "02", label: "Дизайн-система" },
  { n: "03", label: "Фронтенд и моушн" },
  { n: "04", label: "Звук и музыка" },
];

const STATS = [
  { from: 0, to: 7, pad: 2, label: "лет практики" },
  { from: 0, to: 48, pad: 2, label: "проектов" },
  { from: 0, to: 12, pad: 2, label: "релизов" },
  { from: 0, to: 6, pad: 2, label: "стран" },
];

export default function Studio() {
  const root = useRef<HTMLElement>(null);

  useEffect(() => {
    const ctx = gsap.context(() => {
      if (prefersReduced()) return;
      gsap.from("[data-statement]", {
        y: 34,
        opacity: 0,
        duration: 1.1,
        ease: EASE,
        scrollTrigger: { trigger: "[data-statement]", start: "top 88%" },
      });
      gsap.from("[data-figure] figcaption", {
        y: 26,
        opacity: 0,
        duration: 1,
        ease: EASE,
        scrollTrigger: { trigger: "[data-figure]", start: "top 80%" },
      });
      gsap.fromTo(
        "[data-figure] img",
        { yPercent: 9, scale: 1.18 },
        {
          yPercent: -9,
          scale: 1.18,
          ease: "none",
          scrollTrigger: {
            trigger: "[data-figure]",
            start: "top bottom",
            end: "bottom top",
            scrub: true,
          },
        }
      );
      gsap.from("[data-stat]", {
        yPercent: 40,
        opacity: 0,
        duration: 1,
        ease: EASE,
        stagger: 0.07,
        scrollTrigger: { trigger: "[data-stats]", start: "top 90%" },
      });
    }, root);
    return () => ctx.revert();
  }, []);

  return (
    <section
      ref={root}
      id="studio"
      data-header-theme="light"
      className="relative bg-ash text-ink"
    >
      <div className="gut pt-[clamp(56px,9vh,130px)] pb-[clamp(40px,6vh,90px)]">
        <div className="flex items-end justify-between gap-4 border-b border-black/25 pb-[0.8rem]">
          <span className="label opacity-60">03 — Studio</span>
          <span className="num flex items-center gap-[0.5rem] text-[0.7rem] tracking-[0.12em] opacity-60">
            <span>2019</span>
            <span>→</span>
            <Odometer from={2019} to={2026} pad={4} />
          </span>
        </div>

        <div className="mt-[clamp(24px,4vw,64px)] grid grid-cols-12 gap-x-[clamp(12px,1.6vw,28px)] gap-y-[clamp(24px,3vw,48px)]">
          <div className="col-span-12 lg:col-span-3">
            <span className="label block opacity-55">Практика</span>
            <ul className="mt-[1rem]">
              {PRACTICE.map((item) => (
                <li
                  key={item.n}
                  className="flex items-baseline gap-[0.8rem] border-b border-black/20 py-[0.6rem]"
                >
                  <span className="label opacity-45">{item.n}</span>
                  <span className="text-[clamp(14px,1.02rem,17px)] tracking-[-0.01em]">
                    {item.label}
                  </span>
                </li>
              ))}
            </ul>
          </div>

          <div className="col-span-12 lg:col-span-9">
            <p
              data-statement
              className="max-w-[19ch] text-[clamp(26px,3.7vw,66px)] font-medium leading-[1.02] tracking-[-0.04em]"
            >
              Работаю на стыке интерфейса и звука — и люблю, когда там тесно.
            </p>

            <div className="mt-[clamp(20px,2.6vw,44px)] grid gap-[clamp(14px,1.6vw,28px)] md:grid-cols-2">
              <p className="copy opacity-80">
                Семь лет собираю продукты, сайты и айдентику: дизайн-системы,
                фронтенд, моушн и запись музыки. Один и тот же принцип везде —
                ритм, сетка и честные детали.
              </p>
              <p className="copy opacity-80">
                Работаю один или встроенной частью команды. Люблю плотные сетки,
                микровзаимодействия с характером и код, который не стыдно открыть
                через год.
              </p>
            </div>
          </div>
        </div>
      </div>

      <figure data-figure className="relative mx-[var(--gut)] overflow-hidden">
        <img
          src={STUDIO_IMAGE}
          alt="Рабочее место ночью: монитор, наушники, блокноты и тёплый свет настольной лампы"
          className="aspect-[16/9] w-full object-cover md:aspect-[21/9]"
        />
        <figcaption className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-4 bg-gradient-to-t from-black/70 to-transparent px-[clamp(12px,1.6vw,28px)] pb-[clamp(10px,1.4vw,22px)] pt-[clamp(30px,5vw,80px)]">
          <span className="label text-paper/85">Studio — Berlin, 03:41</span>
          <span className="label text-paper/60">shot on 35mm</span>
        </figcaption>
      </figure>

      <div
        data-stats
        className="gut grid grid-cols-2 pt-[clamp(28px,4vw,64px)] pb-[clamp(24px,3vw,52px)] lg:grid-cols-4"
      >
        {STATS.map((s) => (
          <div
            key={s.label}
            data-stat
            className="border-t border-black/25 py-[clamp(14px,1.8vw,28px)] pr-[1rem]"
          >
            <span className="num block text-[clamp(38px,5.5vw,96px)] font-medium leading-[0.9] tracking-[-0.05em]">
              <Odometer from={s.from} to={s.to} pad={s.pad} />
            </span>
            <span className="label mt-[0.6rem] block opacity-55">{s.label}</span>
          </div>
        ))}
      </div>
    </section>
  );
}
