import { useLayoutEffect, useRef } from "react";
import { gsap } from "../lib/gsap";
import { PROJECTS } from "../arena-data";
import "./project-scene.css";

export default function ProjectScene() {
  const root = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const media = gsap.matchMedia();
    media.add("(min-width: 900px) and (min-height: 700px) and (prefers-reduced-motion: no-preference)", () => {
      const panels = [...root.current!.querySelectorAll<HTMLElement>(".project-scene__panel")];
      gsap.set(panels.slice(1), { autoAlpha: 0 });
      const timeline = gsap.timeline({
        defaults: { ease: "power2.inOut" },
        scrollTrigger: { trigger: root.current, start: "top top", end: "+=195%", pin: true, scrub: true, invalidateOnRefresh: true },
      });
      panels.forEach((panel, index) => {
        const start = index * 1.35;
        timeline.addLabel("project-" + index, start);
        if (index > 0) timeline.set(panel, { autoAlpha: 1 }, start);
        if (index) timeline.fromTo(panel.querySelectorAll(".project-scene__strip"),
          { xPercent: i => i % 2 ? 110 : -110, rotationY: i => i % 2 ? 28 : -28, scale: 1.15 },
          { xPercent: 0, rotationY: 0, scale: 1, duration: .8, stagger: .09 }, start);
        if (index) timeline.fromTo(panel.querySelectorAll("[data-project-copy]"),
          { yPercent: 110, opacity: 0 }, { yPercent: 0, opacity: 1, duration: .7, stagger: .08 }, start + .25);
        timeline.to(panel.querySelector(".project-scene__image"), { scale: 1.015, rotation: -.25, duration: 1.1, ease: "none" }, start + (index ? .4 : 0));
        if (index < panels.length - 1) {
          timeline.to(panel, { autoAlpha: 0, scale: .9, rotationX: 7, yPercent: -8, duration: .55 }, start + 1.24);
        }
      });
    }, root);
    media.add("(max-width: 899px), (max-height: 699px) and (prefers-reduced-motion: no-preference)", () => {
      root.current!.querySelectorAll(".project-scene__panel").forEach(panel => {
        gsap.from(panel.querySelector(".project-scene__image"), {
          y: 40, scale: .92, rotation: 2, duration: 1, ease: "expo.out",
          scrollTrigger: { trigger: panel, start: "top 90%", once: true },
        });
      });
    }, root);
    return () => media.revert();
  }, []);

  return <div ref={root} className="project-scene">
    {PROJECTS.map((project, index) => <article className="project-scene__panel" key={project.id}>
      <div className="project-scene__copy">
        <span className="label project-scene__index" data-project-copy>611 / SELECTED WORK · 0{index + 1} · {project.year}</span>
        <h3 data-project-copy>{project.title}</h3>
        <span className="label project-scene__role" data-project-copy>{project.type}</span>
        <p data-project-copy>{project.tagline}</p>
        <div className="project-scene__facts" data-project-copy>
          {project.highlights.map(item => <div key={item.label}><strong>{item.value}</strong><span>{item.label}</span></div>)}
        </div>
        <a data-route href={"/work/" + project.id} data-project-copy>Смотреть разбор ↗</a>
      </div>
      <a data-route className="project-scene__image" href={"/work/" + project.id} aria-label={`Кейс ${project.title}`}>
        {[0, 1, 2, 3].map(strip => <div className="project-scene__strip" key={strip} style={{
          backgroundImage: `url(${project.image})`,
          clipPath: `inset(0 ${75-strip*25}% 0 ${strip*25}%)`,
        }} />)}
        <span className="project-scene__visit label">Открыть кейс ↗</span>
      </a>
    </article>)}
  </div>;
}
