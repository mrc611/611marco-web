import { scrollToSafe } from "../lib/nav";

export default function Footer() {
  return (
    <footer data-header-theme="dark" className="bg-ink text-paper">
      <div className="gut pt-[clamp(36px,6vh,90px)] pb-[clamp(18px,3vh,40px)]">
        <div className="flex flex-wrap items-end justify-between gap-6 border-b border-white/15 pb-[clamp(12px,2vw,26px)]">
          <span className="block text-[clamp(46px,12.5vw,230px)] font-medium leading-[0.8] tracking-[-0.055em]">
            611marco
          </span>
          <button
            type="button"
            onClick={() => scrollToSafe("#top")}
            className="label border border-white/30 px-[0.8rem] py-[0.5rem] transition-colors duration-500 ease-pk hover:bg-paper hover:text-ink"
          >
            Наверх ↑
          </button>
        </div>

        <div className="grid grid-cols-12 gap-x-[clamp(12px,1.6vw,28px)] gap-y-[0.6rem] pt-[clamp(12px,1.8vw,26px)]">
          <span className="label col-span-12 opacity-55 md:col-span-4">
            © 2019–2027 · 611® studio.
          </span>
          <span className="label col-span-12 opacity-55 md:col-span-4 md:text-center">
            developer, designer (web, product, brand, sound)
          </span>
          <span className="label col-span-12 opacity-55 md:col-span-4 md:text-right">
            Berlin — worldwide
          </span>
        </div>
      </div>
    </footer>
  );
}
