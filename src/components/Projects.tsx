import { useEffect, useRef, useState } from "react";
import { gsap, ScrollTrigger, EASE, canHover, prefersReduced } from "../lib/gsap";
import { scrollToSafe } from "../lib/nav";
import { PROJECTS } from "../data";

const pad = (n: number) => String(n).padStart(2, "0");

export default function Projects() {
  const root = useRef<HTMLElement>(null);
  const preview = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState<string | null>(null);
  const [current, setCurrent] = useState(1);

  /* entrance + running index */
  useEffect(() => {
    const ctx = gsap.context(() => {
      if (!prefersReduced()) {
        gsap.from("[data-intro]", {
          y: 30,
          opacity: 0,
          duration: 1.05,
          ease: EASE,
          scrollTrigger: { trigger: "[data-intro]", start: "top 90%" },
        });
        gsap.from("[data-reveal]", {
          yPercent: 45,
          duration: 1.15,
          ease: EASE,
          stagger: 0.07,
          scrollTrigger: { trigger: "[data-list]", start: "top 85%" },
        });
      }

      gsap.utils.toArray<HTMLElement>("[data-row]").forEach((el, i) => {
        ScrollTrigger.create({
          trigger: el,
          start: "top 58%",
          end: "bottom 58%",
          onToggle: (self) => {
            if (self.isActive) setCurrent(i + 1);
          },
        });
      });
    }, root);
    return () => ctx.revert();
  }, []);

  /* cursor-following preview */
  useEffect(() => {
    const el = preview.current;
    if (!el || !canHover()) return;
    gsap.set(el, { xPercent: -50, yPercent: -50, opacity: 0, scale: 0.9, rotate: -3.5 });
    const xTo = gsap.quickTo(el, "x", { duration: 0.75, ease: EASE });
    const yTo = gsap.quickTo(el, "y", { duration: 0.75, ease: EASE });
    const move = (e: MouseEvent) => {
      xTo(e.clientX);
      yTo(e.clientY);
    };
    window.addEventListener("mousemove", move);
    return () => {
      window.removeEventListener("mousemove", move);
      gsap.killTweensOf(el);
    };
  }, []);

  useEffect(() => {
    const el = preview.current;
    if (!el || !canHover()) return;
    gsap.to(el, {
      opacity: active ? 1 : 0,
      scale: active ? 1 : 0.9,
      duration: 0.55,
      ease: EASE,
      overwrite: "auto",
    });
  }, [active]);

  return (
    <section
      ref={root}
      id="work"
      data-header-theme="dark"
      className="relative bg-ink text-paper"
    >
      <div className="gut pt-[clamp(56px,9vh,130px)] pb-[clamp(26px,4vh,60px)]">
        <div className="flex items-end justify-between gap-4 border-b border-white/15 pb-[0.8rem]">
          <span className="label opacity-60">02 — Projects</span>
          <span className="label hidden opacity-40 lg:inline">
            наведите на строку — превью
          </span>
          <span className="num text-[0.7rem] tracking-[0.12em] opacity-60">
            {pad(current)} / {pad(PROJECTS.length)}
          </span>
        </div>

        <div className="mt-[clamp(20px,3vw,44px)] grid grid-cols-12 gap-x-[clamp(12px,1.6vw,28px)] gap-y-[clamp(16px,2vw,30px)]">
          <p
            data-intro
            className="col-span-12 max-w-[16ch] text-[clamp(26px,4vw,72px)] font-medium leading-[1.02] tracking-[-0.04em] lg:col-span-7"
          >
            Избранные проекты
          </p>
          <p className="copy col-span-12 self-end opacity-55 lg:col-span-4 lg:col-start-9">
            Шесть работ, где интерфейс, бренд и звук собираются в одну систему —
            от исследования и прототипа до кода, который живёт в продакшене.
          </p>
        </div>
      </div>

      <ul data-list className="project-list gut border-t border-white/15">
        {PROJECTS.map((p, i) => (
          <li
            key={p.id}
            data-row
            className="project-row overflow-hidden border-b border-white/15"
            onMouseEnter={() => setActive(p.id)}
            onMouseLeave={() => setActive((prev) => (prev === p.id ? null : prev))}
          >
            <div
              data-reveal
              className="grid grid-cols-12 items-baseline gap-x-[clamp(10px,1.4vw,24px)] gap-y-[0.7rem] py-[clamp(16px,2.1vw,34px)]"
            >
              <span className="label col-span-3 opacity-45 md:col-span-1">{pad(i + 1)}</span>

              <h3 className="row-link col-span-9 text-[clamp(26px,4.3vw,74px)] font-medium leading-[0.98] tracking-[-0.04em] md:col-span-5">
                {p.title}
              </h3>

              <p className="copy col-span-12 opacity-45 md:col-span-3 md:opacity-55">
                {p.blurb}
              </p>

              <span className="label col-span-7 opacity-55 md:col-span-2">{p.role}</span>
              <span className="label col-span-5 text-right opacity-55 md:col-span-1">
                {p.year}
              </span>

              <div className="col-span-12 mt-[0.4rem] lg:hidden">
                <img
                  src={p.image}
                  alt={p.title}
                  loading="lazy"
                  className="aspect-[16/11] w-full object-cover opacity-85"
                />
              </div>
            </div>
          </li>
        ))}
      </ul>

      <div className="gut flex items-center justify-between py-[clamp(20px,3vh,44px)]">
        <span className="label opacity-45">Полный список — по запросу</span>
        <a
          href="#contact"
          onClick={(e) => {
            e.preventDefault();
            scrollToSafe("#contact");
          }}
          className="label border border-white/30 px-[0.8rem] py-[0.5rem] transition-colors duration-500 ease-pk hover:bg-paper hover:text-ink"
        >
          Обсудить проект →
        </a>
      </div>

      {/* cursor preview */}
      <div
        ref={preview}
        aria-hidden="true"
        className="pointer-events-none fixed left-0 top-0 z-[70] hidden h-[clamp(230px,25vw,370px)] w-[clamp(165px,17vw,265px)] overflow-hidden bg-graphite opacity-0 shadow-[0_30px_70px_rgba(0,0,0,0.55)] lg:block"
      >
        {PROJECTS.map((p) => (
          <img
            key={p.id}
            src={p.image}
            alt=""
            className={[
              "absolute inset-0 h-full w-full object-cover transition-opacity duration-500 ease-pk",
              active === p.id ? "opacity-100" : "opacity-0",
            ].join(" ")}
          />
        ))}
        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 to-transparent px-[0.7rem] pb-[0.6rem] pt-[1.6rem]">
          <span className="label block text-paper/90">
            {active ? PROJECTS.find((p) => p.id === active)?.year : ""}
          </span>
        </div>
      </div>
    </section>
  );
}
