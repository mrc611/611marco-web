import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";

gsap.registerPlugin(ScrollTrigger);

/* The signature easing of the reference site: cubic-bezier(.625, .05, 0, 1) */
function cubicBezier(p1x: number, p1y: number, p2x: number, p2y: number) {
  const A = (a: number, b: number) => 1 - 3 * b + 3 * a;
  const B = (a: number, b: number) => 3 * b - 6 * a;
  const C = (a: number) => 3 * a;
  const calc = (t: number, a: number, b: number) =>
    ((A(a, b) * t + B(a, b)) * t + C(a)) * t;
  const slope = (t: number, a: number, b: number) =>
    3 * A(a, b) * t * t + 2 * B(a, b) * t + C(a);

  return (x: number) => {
    if (x <= 0) return 0;
    if (x >= 1) return 1;
    let t = x;
    for (let i = 0; i < 8; i++) {
      const err = calc(t, p1x, p2x) - x;
      if (Math.abs(err) < 1e-5) break;
      const d = slope(t, p1x, p2x);
      if (Math.abs(d) < 1e-6) break;
      t -= err / d;
    }
    return calc(t, p1y, p2y);
  };
}

gsap.registerEase("pk", cubicBezier(0.625, 0.05, 0, 1) as never);

export const EASE = "pk";

export const prefersReduced = () =>
  typeof window !== "undefined" &&
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export const canHover = () =>
  typeof window !== "undefined" &&
  window.matchMedia("(hover: hover) and (pointer: fine)").matches;

/* smooth scrolling wired into the gsap ticker */
let lenis: Lenis | null = null;

export function initSmoothScroll() {
  if (prefersReduced()) return null;
  if (lenis) return lenis;
  lenis = new Lenis({
    duration: 1.15,
    easing: (t: number) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
    touchMultiplier: 1.6,
  });
  lenis.on("scroll", ScrollTrigger.update);
  gsap.ticker.add((time: number) => lenis?.raf(time * 1000));
  gsap.ticker.lagSmoothing(0);
  return lenis;
}

export function scrollTo(target: string) {
  const el = document.querySelector(target);
  if (!el) return;
  if (lenis) lenis.scrollTo(el as HTMLElement, { offset: -10 });
  else (el as HTMLElement).scrollIntoView({ behavior: "smooth" });
}

export { gsap, ScrollTrigger };
