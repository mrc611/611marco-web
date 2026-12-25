import { useEffect, useLayoutEffect, useState } from "react";
import Preloader from "./components/Preloader";
import Hero from "./components/Hero";
import Manifesto from "./components/Manifesto";
import TeamCards from "./components/TeamCards";
import RemainingSections from "./components/RemainingSections";
import { ScrollTrigger, initSmoothScroll } from "./lib/gsap";

import { PROJECTS } from "./arena-data";

const homeTitle = document.title;
const description = document.querySelector<HTMLMetaElement>('meta[name="description"]')!;
const homeDescription = description.content;
const currentProject = () => PROJECTS.find(p => location.pathname.replace(/\/$/, "") === "/work/" + p.id);

export default function App() {
  const [project, setProject] = useState(currentProject);
  const [intro, setIntro] = useState(!project && !location.hash);
  const [ready, setReady] = useState(!intro);

  useLayoutEffect(() => {
    const old = history.scrollRestoration;
    history.scrollRestoration = "manual";
    const restore = () => {
      setIntro(false);
      setReady(true);
      setProject(currentProject());
    };
    const navigate = (event: MouseEvent) => {
      const link = (event.target as Element).closest<HTMLAnchorElement>("a[data-route]");
      if (!link || event.defaultPrevented || event.button || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
      event.preventDefault();
      history.replaceState({ ...history.state, y: window.scrollY }, "");
      history.pushState({}, "", link.href);
      restore();
    };
    document.addEventListener("click", navigate);
    window.addEventListener("popstate", restore);
    return () => {
      history.scrollRestoration = old;
      document.removeEventListener("click", navigate);
      window.removeEventListener("popstate", restore);
    };
  }, []);

  useLayoutEffect(() => {
    document.title = project ? project.title + " — 611®" : homeTitle;
    description.content = project?.tagline ?? homeDescription;
    ScrollTrigger.refresh();
    const target = document.getElementById(location.hash.slice(1));
    const y = history.state?.y ?? (target ? target.getBoundingClientRect().top + scrollY : 0);
    const scroll = initSmoothScroll();
    scroll?.resize();
    if (scroll) scroll.scrollTo(y, { immediate: true, force: true });
    else window.scrollTo(0, y);
    if (!intro) document.querySelector("main")?.focus({ preventScroll: true });
  }, [project, intro]);

  useEffect(() => {
    const refresh = () => ScrollTrigger.refresh();
    document.fonts.ready.then(refresh);
    window.addEventListener("load", refresh);
    return () => window.removeEventListener("load", refresh);
  }, []);

  if (project) {
    const next = PROJECTS[(PROJECTS.indexOf(project) + 1) % PROJECTS.length];
    return <main className="grain case-page gut" key={project.id} tabIndex={-1}>
      <nav><a href="/#work" data-route>← Все проекты</a><span>{project.year} / 611®</span></nav>
      <h1>{project.title}</h1>
      <p>{project.tagline}</p>
      <a href={project.url} target="_blank" rel="noreferrer" className="project-case__visual">
        <img src={project.image} width="1200" height="750" alt={project.imageAlt} />
        <span className="project-case__visit label">{project.domain} ↗</span>
      </a>
      <div className="case-metrics">{project.highlights.map(item =>
        <div key={item.label}><strong>{item.value}</strong>{item.label}</div>)}</div>
      <div className="case-body"><h2>Что сделали</h2>
        <div><ul className="project-case__facts">{project.facts.map(f => <li key={f}>{f}</li>)}</ul>
          <div className="project-case__bottom">{project.stack.join(" · ")}</div>
        </div>
      </div>
      <nav><a data-route href="/#contact">Обсудить проект</a>
        <a data-route href={"/work/" + next.id}>Дальше · {next.title} →</a></nav>
    </main>;
  }

  return (
    <div className="grain relative min-h-screen bg-paper">
      {intro && <Preloader onDone={() => setReady(true)} />}

      <main tabIndex={-1}>
        <Hero started={ready} />
        <Manifesto />
        <TeamCards />
        <RemainingSections />
      </main>

    </div>
  );
}
