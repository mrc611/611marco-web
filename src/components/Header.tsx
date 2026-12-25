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

export default function Header({ theme }: { theme: "light" | "dark" }) {
  const dark = theme === "dark";

  return (
    <header
      className={[
        "fixed inset-x-0 top-0 z-[80] transition-colors duration-700 ease-pk",
        dark ? "text-paper" : "text-ink",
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
          aria-label="611studio — наверх"
        >
          <Monogram className="h-[1.15rem] w-[1.15rem]" />
          <span className="label hidden sm:inline">611studio</span>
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
                  className="label group relative inline-block py-1 opacity-60 transition-opacity duration-500 ease-pk hover:opacity-100"
                >
                  <span className="relative">
                    {item.label}
                    <span className="absolute -bottom-[3px] left-0 h-px w-full origin-right scale-x-0 bg-current transition-transform duration-500 ease-pk group-hover:origin-left group-hover:scale-x-100" />
                  </span>
                </a>
              </li>
            ))}
          </ul>

          <a
            href="#contact"
            onClick={(e) => {
              e.preventDefault();
              scrollToSafe("#contact");
            }}
            className="label group inline-flex items-center gap-[0.45rem] py-1"
          >
            <span className="relative">
              Обсудить проект
              <span className="absolute -bottom-[3px] left-0 h-px w-full origin-right scale-x-0 bg-current transition-transform duration-500 ease-pk group-hover:origin-left group-hover:scale-x-100" />
            </span>
            <span className="transition-transform duration-500 ease-pk group-hover:translate-x-[3px]">
              ↗
            </span>
          </a>
        </nav>
      </div>
    </header>
  );
}
