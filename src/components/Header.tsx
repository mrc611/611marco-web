import { useEffect, useState } from "react";
import { NAV_ITEMS, scrollToSafe } from "../lib/nav";

function Monogram({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <path
        d="M3 19.5V5.2l9 9.4 9-9.4v14.3"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.4"
        strokeLinejoin="miter"
        strokeLinecap="square"
      />
      <circle cx="12" cy="20.4" r="1.6" fill="#ff6831" />
    </svg>
  );
}

function useClock() {
  const [time, setTime] = useState("--:--:--");
  useEffect(() => {
    const fmt = new Intl.DateTimeFormat("en-GB", {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hour12: false,
      timeZone: "Europe/Berlin",
    });
    const tick = () => setTime(fmt.format(new Date()));
    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, []);
  return time;
}

export default function Header({ theme }: { theme: "light" | "dark" }) {
  const time = useClock();
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const dark = theme === "dark";

  return (
    <header
      className={[
        "fixed inset-x-0 top-0 z-[80] transition-colors duration-700 ease-pk",
        dark ? "text-paper" : "text-ink",
        scrolled
          ? dark
            ? "border-b border-white/15"
            : "border-b border-black/15"
          : "border-b border-transparent",
      ].join(" ")}
    >
      <div className="gut flex h-[3.4rem] items-center justify-between gap-4">
        <a
          href="#top"
          onClick={(e) => {
            e.preventDefault();
            scrollToSafe("#top");
          }}
          className="group flex items-center gap-[0.55rem]"
          aria-label="Mark Azhusin — наверх"
        >
          <Monogram className="h-[1.15rem] w-[1.15rem]" />
          <span className="label hidden sm:inline">611marco</span>
        </a>

        <nav className="flex items-center gap-[1.4rem]">
          <ul className="hidden items-center gap-[1.4rem] md:flex">
            {NAV_ITEMS.map((item) => (
              <li key={item.target}>
                <a
                  href={item.target}
                  onClick={(e) => {
                    e.preventDefault();
                    scrollToSafe(item.target);
                  }}
                  className="label group relative inline-block py-1 opacity-70 transition-opacity duration-500 ease-pk hover:opacity-100"
                >
                  <span className="relative">
                    {item.label}
                    <span className="absolute -bottom-[3px] left-0 h-px w-full origin-right scale-x-0 bg-current transition-transform duration-500 ease-pk group-hover:scale-x-100" />
                  </span>
                </a>
              </li>
            ))}
          </ul>

          <span className="label hidden opacity-45 lg:inline">Berlin</span>
          <span className="num text-[0.66rem] tracking-[0.1em] opacity-70">{time}</span>

          <a
            href="#contact"
            onClick={(e) => {
              e.preventDefault();
              scrollToSafe("#contact");
            }}
            className={[
              "label border px-[0.7rem] py-[0.4rem] transition-colors duration-500 ease-pk",
              dark
                ? "border-white/30 hover:bg-paper hover:text-ink"
                : "border-black/30 hover:bg-ink hover:text-paper",
            ].join(" ")}
          >
            Написать
          </a>
        </nav>
      </div>
    </header>
  );
}
