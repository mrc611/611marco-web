import { useEffect, useState } from "react";
import Header from "./components/Header";
import Preloader from "./components/Preloader";
import Hero from "./components/Hero";
import Projects from "./components/Projects";
import Marquee from "./components/Marquee";
import Studio from "./components/Studio";
import Contact from "./components/Contact";
import Footer from "./components/Footer";
import { gsap, ScrollTrigger, initSmoothScroll } from "./lib/gsap";

export default function App() {
  const [ready, setReady] = useState(false);
  const [theme, setTheme] = useState<"light" | "dark">("light");

  useEffect(() => {
    let lenis: ReturnType<typeof initSmoothScroll> = null;
    try {
      lenis = initSmoothScroll();
    } catch {
      lenis = null;
    }
    (window as unknown as { __lenis?: unknown }).__lenis = lenis;

    const ctx = gsap.context(() => {
      gsap.utils.toArray<HTMLElement>("[data-header-theme]").forEach((el) => {
        ScrollTrigger.create({
          trigger: el,
          start: "top 12%",
          end: "bottom 12%",
          onToggle: (self) => {
            if (self.isActive) {
              setTheme(el.dataset.headerTheme === "dark" ? "dark" : "light");
            }
          },
        });
      });
    });

    const refresh = () => ScrollTrigger.refresh();
    window.addEventListener("load", refresh);
    const t1 = window.setTimeout(refresh, 400);
    const t2 = window.setTimeout(refresh, 1600);

    return () => {
      window.removeEventListener("load", refresh);
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      ctx.revert();
    };
  }, []);

  return (
    <div className="grain relative min-h-screen bg-paper">
      <Header theme={theme} />
      <Preloader onDone={() => setReady(true)} />

      <main>
        <Hero started={ready} />
        <Projects />
        <Marquee />
        <Studio />
        <Contact />
      </main>

      <Footer />
    </div>
  );
}
