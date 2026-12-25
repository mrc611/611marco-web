import { Fragment, useLayoutEffect, useRef, useState } from "react";
import type { PointerEvent } from "react";
import { SERVICES } from "../arena-services";
import { VULNERABILITIES } from "../arena-data";
import { gsap } from "../lib/gsap";
import "./studio-cards.css";

export function ServiceStack() {
  const stack = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const root = stack.current!;
    const media = gsap.matchMedia();
    media.add("(prefers-reduced-motion: no-preference)", () => {
      // The markers stay in document flow while the panels are stuck to the top.
      const markers = root.querySelectorAll(".service-marker");
      root.querySelectorAll<HTMLElement>(".service-layer").forEach((layer, index) => {
        const arrival = { trigger: markers[index], start: "top bottom", end: "top 12%", scrub: true };
        gsap.from(layer.querySelector(".service-object"), {
          yPercent: 9, rotation: index % 2 ? 7 : -7, scale: .93, ease: "power1.out", scrollTrigger: arrival,
        });
        gsap.fromTo(layer.querySelector(".service-type"),
          { xPercent: 9 }, { xPercent: -3, ease: "none", scrollTrigger: { ...arrival } });
        if (!markers[index + 1]) return;
        const panel = layer.querySelector<HTMLElement>(".service-panel")!;
        const pinTop = () => parseFloat(getComputedStyle(layer).top);
        const next = markers[index + 1].nextElementSibling as HTMLElement;
        const timeline = gsap.timeline({
          scrollTrigger: {
            trigger: markers[index + 1],
            start: () => "top " + (pinTop() + layer.offsetHeight * .89) + "px",
            end: () => "top " + (pinTop() + Math.max(2, layer.offsetHeight - next.offsetHeight)) + "px",
            scrub: true, invalidateOnRefresh: true,
            onRefresh: () => {
              layer.classList.toggle("fits-screen", layer.offsetHeight + pinTop() < window.innerHeight);
            },
          },
        });
        timeline.to(panel, { scale: .93, duration: 1, ease: "none" }, 0)
          .to(panel, { opacity: .58, duration: .8, ease: "none" }, 0)
          .to(panel, { opacity: 0, duration: .2, ease: "power1.inOut" }, .8)
          .fromTo(panel, { filter: "blur(0px)" }, { filter: "blur(4px)", duration: .78, ease: "none" }, .22);
      });
      return () => root.querySelectorAll(".fits-screen").forEach(el => el.classList.remove("fits-screen"));
    }, stack);
    return () => media.revert();
  }, []);

  return <div className="service-stack" ref={stack}>
    {SERVICES.map((service, index) => <Fragment key={service.n}>
      <div aria-hidden="true" className="service-marker" />
      <article className="service-layer" data-print={index}>
        <div className="service-panel">
          <div className="service-index mono">
            <span>{String(index + 1).padStart(2, "0")}</span>
            <i aria-hidden="true" /> {String(SERVICES.length).padStart(2, "0")}
          </div>
          <div className="service-plate" aria-hidden="true">
            <span className="service-type">{service.big}</span>
            <div className="service-object" />
          </div>
          <div className="service-copy">
            <h3>{service.title}</h3>
            <p>{service.desc}</p>
          </div>
          <ul>{service.tags.map(tag => <li key={tag}>{tag}</li>)}</ul>
        </div>
      </article>
    </Fragment>)}
  </div>;
}

function inspectPrint(event: PointerEvent<HTMLDivElement>) {
  if (event.pointerType !== "mouse") return;
  // Use local coordinates so the magnification stays registered while the print rotates.
  const { offsetX, offsetY } = event.nativeEvent;
  event.currentTarget.style.setProperty("--lens-x", offsetX + "px");
  event.currentTarget.style.setProperty("--lens-y", offsetY + "px");
}

function AuditCard({ item, index }: { item: typeof VULNERABILITIES[number]; index: number }) {
  const [open, setOpen] = useState(false);
  const contentId = "symptoms-" + item.id;
  const action = open ? "Скрыть признаки" : "Показать признаки";
  return <article className="audit-card" data-print={index}>
    <div className="audit-caption mono">
      <span>{item.code}</span><span>{item.tag}</span>
    </div>
    <div className="radiograph" aria-hidden="true">
      <div className="radiograph-print" onPointerMove={inspectPrint} onPointerEnter={inspectPrint} />
      <div className="scan-band" />
      <div className="scan-ruler" />
    </div>
    <h3>{item.title}</h3>
    <p>{item.desc}</p>
    <button className="audit-toggle" type="button" aria-controls={contentId}
      aria-label={`${action} — ${item.title}`} aria-expanded={open} onClick={() => setOpen(!open)}>
      {action}<span aria-hidden="true" />
    </button>
    <ul className="audit-symptoms" id={contentId} aria-hidden={!open}>
      {item.symptoms.map(symptom => <li key={symptom}>{symptom}</li>)}
    </ul>
  </article>;
}

export function AuditCards() {
  const grid = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const media = gsap.matchMedia();
    media.add("(prefers-reduced-motion: no-preference)", () => {
      grid.current!.querySelectorAll(".radiograph").forEach((frame, index) => {
        const timeline = gsap.timeline({
          scrollTrigger: { trigger: frame, start: "top 96%", end: "bottom 64%", scrub: true },
          defaults: { ease: "none" },
        });
        timeline.fromTo(frame.querySelector(".scan-band"),
          { yPercent: 0 }, { yPercent: 100, duration: 1 }, 0);
        timeline.fromTo(frame.querySelector(".radiograph-print"),
          { opacity: .25, scale: 1.08, rotation: index === 2 ? -36 : 0 },
          { opacity: 1, scale: 1, rotation: 0, duration: .85 }, 0);
      });
    }, grid);
    return () => media.revert();
  }, []);
  return <div className="vulnerability-grid" ref={grid}>
    {VULNERABILITIES.map((item, index) => <AuditCard key={item.id} item={item} index={index} />)}
  </div>;
}
