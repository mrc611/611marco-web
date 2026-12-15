import { NAV } from "../data";

export const NAV_ITEMS = NAV;

export function scrollToSafe(target: string) {
  const el = document.querySelector(target) as HTMLElement | null;
  if (!el) return;
  // lenis instance is registered lazily by App
  const lenis = (window as unknown as { __lenis?: { scrollTo: (t: HTMLElement, o?: object) => void } })
    .__lenis;
  if (lenis) lenis.scrollTo(el, { offset: -8 });
  else el.scrollIntoView({ behavior: "smooth", block: "start" });
}
