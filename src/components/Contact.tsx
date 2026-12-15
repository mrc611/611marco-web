import { useState } from "react";
import { LINKS } from "../data";

export default function Contact() {
  const [sent, setSent] = useState(false);

  return (
    <section
      id="contact"
      data-header-theme="light"
      className="relative bg-flare text-ink"
    >
      <div className="gut pt-[clamp(56px,9vh,130px)] pb-[clamp(40px,6vh,90px)]">
        <div className="flex items-end justify-between gap-4 border-b border-black/30 pb-[0.8rem]">
          <span className="label opacity-70">04 — Contact</span>
          <span className="label opacity-70">Отвечаю в течение дня</span>
        </div>

        <div className="mt-[clamp(24px,4vw,60px)] grid grid-cols-12 gap-x-[clamp(12px,1.6vw,28px)] gap-y-[clamp(28px,4vw,56px)]">
          <div className="col-span-12 lg:col-span-7">
            <h2 className="max-w-[15ch] text-[clamp(30px,5vw,92px)] font-medium leading-[0.98] tracking-[-0.045em]">
              Есть задача — напишите.
            </h2>
            <p className="copy mt-[clamp(14px,1.8vw,26px)] max-w-[46ch] opacity-80">
              Расскажите о продукте, сроках и том, что должно получиться в итоге.
              Отвечу в течение дня и предложу формат работы: от разовой
              консультации до полного цикла.
            </p>

            {sent ? (
              <p
                className="fade-up mono mt-[clamp(22px,3vw,44px)] inline-block border border-black/40 px-[1rem] py-[0.7rem] text-[clamp(14px,1.05rem,18px)]"
                role="status"
              >
                Спасибо — отвечу в течение дня.
              </p>
            ) : (
              <form
                className="mt-[clamp(22px,3vw,44px)] max-w-[460px]"
                onSubmit={(e) => {
                  e.preventDefault();
                  setSent(true);
                }}
              >
                <label className="label block opacity-70" htmlFor="email">
                  Почта или телефон
                </label>
                <input
                  id="email"
                  className="field mt-[0.4rem]"
                  type="text"
                  required
                  placeholder="you@studio.com"
                  autoComplete="email"
                />
                <button
                  type="submit"
                  className="label mt-[1.1rem] bg-ink px-[1.4rem] py-[0.85rem] text-paper transition-colors duration-500 ease-pk hover:bg-paper hover:text-ink"
                >
                  Отправить
                </button>
              </form>
            )}
          </div>

          <div className="col-span-12 lg:col-span-4 lg:col-start-9">
            <span className="label block opacity-70">Прямая связь</span>
            <ul className="mt-[1rem] border-t border-black/30">
              {LINKS.map((l) => (
                <li key={l.label} className="border-b border-black/30">
                  <a
                    href={l.href}
                    target={l.href.startsWith("http") ? "_blank" : undefined}
                    rel="noreferrer"
                    className="group flex items-baseline justify-between gap-3 py-[0.85rem] transition-[padding] duration-500 ease-pk hover:pl-[0.6rem]"
                  >
                    <span className="label opacity-60">{l.label}</span>
                    <span className="flex items-baseline gap-[0.5rem] text-[clamp(14px,1.05rem,18px)] tracking-[-0.01em]">
                      {l.value}
                      <svg
                        width="11"
                        height="11"
                        viewBox="0 0 12 12"
                        fill="none"
                        className="translate-x-0 opacity-40 transition-all duration-500 ease-pk group-hover:translate-x-[3px] group-hover:opacity-100"
                        aria-hidden="true"
                      >
                        <path d="M2 10 10 2M4 2h6v6" stroke="currentColor" strokeWidth="1.4" />
                      </svg>
                    </span>
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}
