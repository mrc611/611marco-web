import { useLayoutEffect, useRef } from "react";
import { gsap, ScrollTrigger } from "../lib/gsap";
import "./hero.css";

export default function Hero({ started }: { started: boolean }) {
  const root = useRef<HTMLElement>(null);

  useLayoutEffect(() => {
    const hero = root.current;
    if (!hero || !started) return;

    const media = gsap.matchMedia();
    media.add("(prefers-reduced-motion: no-preference)", () => {
      const digits = hero.querySelectorAll(".hero-digit");
      gsap.set(digits, { yPercent: 110, rotate: 4 });
      gsap.timeline({ defaults: { ease: "expo.out" } })
        .fromTo(".studio-hero__mast", { opacity: 0, y: -18 }, { opacity: 1, y: 0, duration: 0.9 }, 0)
        .to(digits, { yPercent: 0, rotate: 0, duration: 1.3, stagger: 0.09 }, 0.1)
        .fromTo("[data-hero-sub]", { opacity: 0, y: 30 }, { opacity: 1, y: 0, duration: 1, stagger: 0.1 }, 0.55);

      gsap.to(".studio-hero__number", {
        yPercent: -28, scale: 1.12, opacity: 0.12, filter: "blur(6px)", ease: "none",
        scrollTrigger: { trigger: hero, start: "top top", end: "bottom top", scrub: 1 },
      });
      const skew = gsap.quickTo(".studio-hero__body", "skewY", { duration: 0.4, ease: "power3" });
      ScrollTrigger.create({
        onUpdate: (self) => skew(gsap.utils.clamp(-6, 6, self.getVelocity() / -900)),
      });
    }, hero);
    return () => media.revert();
  }, [started]);

  return (
    <section ref={root} id="top" data-header-theme="dark" className="studio-hero gut" aria-labelledby="hero-title">
      <div className="studio-hero__mast">
        <p className="label">независимая студия — est. 2019</p>
        <p className="label">web · product · brand · sound · audit</p>
      </div>
      <div className="studio-hero__body">
        <div className="studio-hero__mark" role="img" aria-label="611">
          <div className="studio-hero__number" aria-hidden="true">
            {Array.from("611", (digit, index) => <span className="hero-digit" key={index}>{digit}</span>)}
          </div>
        </div>
        <div className="studio-hero__foot">
          <h1 id="hero-title" data-hero-sub>
            Студия, которая<br />
            <span>находит уязвимости</span><br />
            и делает <em>деньги</em>
          </h1>
          <div className="studio-hero__brief">
            <p data-hero-sub>Мы проектируем бренды, сайты и продукты. А перед этим — вскрываем бизнес: воронку, позиционирование, экономику. Никакой магии. Только рентген и инженерия.</p>
            <div className="studio-hero__links" data-hero-sub>
              <a href="#contact">Запустить рентген</a>
              <a href="#work">Запечатанные кейсы →</a>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
