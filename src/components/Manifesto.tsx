import { useLayoutEffect, useRef } from "react";
import { gsap } from "../lib/gsap";
import "./manifesto.css";

const COPY = "Мы не делаем «красиво». Мы вскрываем, где бизнес теряет деньги — и пересобираем это в продукт, бренд и систему. Дизайн — это побочный эффект вылеченной экономики.";
const ACCENTS = new Set([5, 9, 15, 16, 18]);

export default function Manifesto() {
  const root = useRef<HTMLElement>(null);

  useLayoutEffect(() => {
    const media = gsap.matchMedia();
    media.add("(prefers-reduced-motion: no-preference)", () => {
      gsap.fromTo(".manifesto-word", { opacity: 0.12 }, {
        opacity: 1,
        stagger: 0.06,
        ease: "none",
        scrollTrigger: {
          trigger: root.current,
          start: "top top",
          end: "+=220%",
          pin: true,
          scrub: 0.6,
        },
      });
    }, root);
    return () => media.revert();
  }, []);

  return (
    <section ref={root} id="manifesto" className="manifesto gut" aria-label="Манифест">
      <p aria-label={COPY}>
        {COPY.split(" ").map((word, index) => (
          <span key={index} aria-hidden="true" className={`manifesto-word${ACCENTS.has(index) ? " manifesto-accent" : ""}`}>{word} </span>
        ))}
      </p>
    </section>
  );
}
