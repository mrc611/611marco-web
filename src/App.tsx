import { useEffect, useState } from "react";
import Preloader from "./components/Preloader";
import Hero from "./components/Hero";
import Manifesto from "./components/Manifesto";
import TeamCards from "./components/TeamCards";
import Projects from "./components/Projects";
import Marquee from "./components/Marquee";
import Studio from "./components/Studio";
import Contact from "./components/Contact";
import Footer from "./components/Footer";
import { ScrollTrigger, initSmoothScroll } from "./lib/gsap";

export default function App() {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let lenis: ReturnType<typeof initSmoothScroll> = null;
    try {
      lenis = initSmoothScroll();
    } catch {
      lenis = null;
    }
    (window as unknown as { __lenis?: unknown }).__lenis = lenis;

    const refresh = () => ScrollTrigger.refresh();
    window.addEventListener("load", refresh);
    const t1 = window.setTimeout(refresh, 400);
    const t2 = window.setTimeout(refresh, 1600);

    return () => {
      window.removeEventListener("load", refresh);
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, []);

  return (
    <div className="grain relative min-h-screen bg-paper">
      <Preloader onDone={() => setReady(true)} />

      <main>
        <Hero started={ready} />
        <Manifesto />
        <TeamCards />
        <Projects />
        <Marquee />
        <Studio />
        <Contact />
      </main>

      <Footer />
    </div>
  );
}
