import { useLayoutEffect, useRef, useState } from "react";
import { gsap } from "../lib/gsap";
import { PROJECTS, type Project } from "../arena-data";
import prime from "../assets/prime-logo.svg";
import tract from "../assets/tract-logo.svg";
import forma from "../assets/forma-mark.png";
import "./project-scene.css";

function MachinedPart() {
  return <svg className="folder-design" viewBox="0 0 400 233" fill="none">
    <g transform="translate(335 101) rotate(-16) skewY(-12)" stroke="currentColor">
      {Array.from({ length: 14 }, (_, i) => (
        <path key={i} transform={`translate(${-i * 3} ${i * 4})`}
          d="M-95 -6 -49 -86 H49 L95 -6 49 74 H-49 Z" strokeWidth={i ? .9 : 2} />
      ))}
      <circle cx="0" cy="-6" r="54" strokeWidth="1.3" />
      <circle cx="0" cy="-6" r="42" strokeDasharray="3 3" />
      <path d="M-135 -6H110 M0 -126V105" strokeDasharray="10 3 2 3" />
    </g>
    <path d="M0 132H400" stroke="currentColor" strokeWidth=".5" opacity=".55" />
    <path d="M0 128H169L161 136H0Z" fill="#db4024" />
    <path d="M174 128h4l-8 8h-4zm9 0h4l-8 8h-4zm9 0h4l-8 8h-4z" fill="#db4024" />
  </svg>;
}

function Mesh() {
  return <svg className="folder-design" viewBox="0 0 400 233" fill="none">
    {Array.from({ length: 41 }, (_, i) => (
      <path key={i} stroke="currentColor" opacity={.25 + i * .014}
        d={`M${-30+i*6} 255 C${200+i*3} ${107+i*3},${145+i*4} ${i*7},435 ${-26+i*4}`} />
    ))}
    {[[194,172],[257,104],[324,69],[365,115],[293,152]].map(([x,y],i) =>
      <g key={x} transform={`translate(${x} ${y})`} fill="currentColor">
        <circle r={i%2 ? 10 : 6} fill="#112927" stroke="currentColor" />
        <circle r={i%2 ? 4 : 2} />
      </g>)}
  </svg>;
}

function Orbits() {
  return <svg className="folder-design" viewBox="0 0 400 233" fill="none">
    <g transform="translate(345 136)">
      <circle cy="-12" r="69" fill="#f5661f" />
      <g stroke="currentColor" strokeWidth="1.15">
        {Array.from({ length: 13 }, (_, i) =>
          <ellipse key={i} rx="147" ry="65" transform={`rotate(${i * 13.85})`} />)}
        <circle r="161" strokeDasharray="1 5" strokeWidth="6" />
      </g>
      <path fill="#fff6db" d="M0 -52Q2 -4 48 0Q2 2 0 52Q-2 2 -48 0Q-2 -4 0 -52Z" />
    </g>
  </svg>;
}

function Cover({ id }: { id: string }) {
  return <span className="folder-cover">
    {id === "prime" ? <MachinedPart /> : id === "tract" ? <Mesh /> : <Orbits />}
    <span className="folder-brand">
      <img src={id === "prime" ? prime : id === "tract" ? tract : forma} alt="" />
      {id === "forma" && "Forma"}
    </span>
    <span className="folder-imprint">611®</span>
  </span>;
}

export default function ProjectScene() {
  const root = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const media = gsap.matchMedia();
    media.add("(prefers-reduced-motion: no-preference)", () => {
      root.current!.querySelectorAll<HTMLElement>(".case-folder").forEach((el, index) => {
        const angle = (index - 1) * 6;
        gsap.from(el.querySelector(".folder-stage"), {
          yPercent: 24, rotation: angle, scale: .88, ease: "power2.out",
          scrollTrigger: { trigger: el, start: "top 98%", end: "top 56%", scrub: true },
        });
      });
    }, root);
    return () => media.revert();
  }, []);

  return <div ref={root} className="project-scene">
    {PROJECTS.map((project, index) => <CaseFolder key={project.id} project={project} index={index} />)}
  </div>;
}

function CaseFolder({ project, index }: { project: Project; index: number }) {
  const [open, setOpen] = useState(false);
  const linkId = "folder-" + project.id;
  return (
    <article className="case-folder" data-case={project.id} data-open={open}>
      <div className="folder-stage" aria-hidden="true">
        <div className="folder-model">
          <span className="folder-back">
            <span className="folder-tab mono"><span>611—0{index + 1}</span></span>
          </span>
          <span className="folder-sheet" />
          <span className="folder-proof">
            <img src={project.image} width="1200" height="750" alt="" loading="lazy" />
          </span>
          <Cover id={project.id} />
        </div>
      </div>
      <h3 className="folder-heading">
        <button type="button" aria-expanded={open} aria-controls={linkId} onClick={() => setOpen(!open)}>
          {project.title}<span aria-hidden="true" />
        </button>
      </h3>
      <a data-route id={linkId} href={"/work/" + project.id} className="folder-link"
        aria-label={`Открыть кейс «${project.title}»`} aria-hidden={!open} tabIndex={open ? 0 : -1}>
        <span>Открыть кейс ↗</span>
      </a>
      <div className="folder-meta">
        <span className="folder-code">{project.code}</span>
        <span>{project.type}</span>
        <span className="folder-status">
          <svg width="14" height="16" viewBox="0 0 14 16" fill="none" stroke="currentColor" strokeWidth="1.3" aria-hidden="true">
            <rect x="1.5" y="7" width="11" height="8" rx="1.7" />
            <path d={open ? "M3.5 7V5a3.5 3.5 0 017 0" : "M3.5 7V5a3.5 3.5 0 017 0V7"} />
          </svg>
          {open ? "Открыт" : "Закрыт"}
        </span>
      </div>
    </article>
  );
}
