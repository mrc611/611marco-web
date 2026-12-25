import { useLayoutEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import { gsap } from "../lib/gsap";
import { VULNERABILITIES, AUDIT_STEPS, QUIZ } from "../arena-data";
import { SERVICES } from "../arena-services";
import "./remaining-sections.css";
import ProjectScene from "./ProjectScene";

function Scanner() {
  const [answers, setAnswers] = useState<number[]>([]);
  const [started, setStarted] = useState(false);
  const question = QUIZ[answers.length];
  const score = answers.reduce((sum, value) => sum + value, 0);
  const done = answers.length === QUIZ.length;
  const heading = useRef<HTMLHeadingElement>(null);

  const focusHeading = () => requestAnimationFrame(() => heading.current?.focus());
  return <div className="business-scanner">
    <div>
      <h3>Сканер<br />уязвимостей</h3>
      <p>5 вопросов. 40 секунд. Честно отвечайте — алгоритм 611 оценит индекс уязвимости вашего бизнеса по шкале 0–231.</p>
      <progress value={answers.length} max={QUIZ.length} aria-label="Прогресс диагностики" />
    </div>
    <div className="scanner-question">
      {!started ? <button className="studio-button" onClick={() => { setStarted(true); focusHeading(); }}>Запустить сканирование →</button> :
        done ? <>
          <h4 ref={heading} tabIndex={-1}>{score < 70 ? "Стабилен" : score < 140 ? "Трещины" : "Критично"}</h4>
          <p className="scanner-score">{score}<small> / 231</small></p>
          <p>{score < 70 ? "Критических утечек не видно. Но дьявол в деталях — точечный аудит воронки даст +15–25% к выручке." : score < 140 ? "Есть 2–3 скрытые утечки. Каждый месяц простоя стоит вам 8–15% выручки. Нужен полный рентген." : "Бизнес течёт сразу в нескольких местах. Хорошая новость: такие кейсы дают самый быстрый рост — x2–x4 за 90 дней."}</p>
          <a href="#contact" className="studio-button">Обсудить результат →</a>
          <button className="studio-text-button" onClick={() => { setAnswers([]); focusHeading(); }}>Пройти заново</button>
        </> : <>
          <span className="label">Вопрос {answers.length + 1} / {QUIZ.length}</span>
          <h4 ref={heading} tabIndex={-1}>{question.q}</h4>
          <div className="scanner-options">{question.options.map(option =>
            <button key={option.t} onClick={() => { setAnswers(previous => [...previous, option.score]); focusHeading(); }}>{option.t}<span aria-hidden="true">↗</span></button>
          )}</div>
          {answers.length > 0 && <button className="studio-text-button" onClick={() => { setAnswers(previous => previous.slice(0, -1)); focusHeading(); }}>← Назад</button>}
        </>}
    </div>
  </div>;
}

function Brief() {
  const [budget, setBudget] = useState("1–3 млн ₽");
  const [prepared, setPrepared] = useState(false);
  const [form, setForm] = useState({ name: "", contact: "", message: "" });
  const submit = (event: FormEvent) => {
    event.preventDefault();
    const body = [form.name, form.contact, "Бюджет " + budget, form.message].join("\n\n");
    window.location.href = "mailto:hello@611.su?subject=" + encodeURIComponent("Бриф для 611") + "&body=" + encodeURIComponent(body);
    setPrepared(true);
  };
  return <form className="studio-brief" onSubmit={submit}>
    <div className="brief-fields">
      <label>Как вас зовут<input autoComplete="name" required value={form.name} onChange={event => setForm({ ...form, name: event.target.value })} /></label>
      <label>Телефон или @telegram<input required value={form.contact} onChange={event => setForm({ ...form, contact: event.target.value })} /></label>
    </div>
    <fieldset><legend>Бюджет — честно</legend>
      <div className="budget-options">{["до 1 млн ₽", "1–3 млн ₽", "3–7 млн ₽", "7+ млн ₽", "сначала аудит"].map(value =>
        <label key={value}><input type="radio" name="budget" checked={budget === value} onChange={() => setBudget(value)} /><span>{value}</span></label>
      )}</div>
    </fieldset>
    <label>Пара слов о задаче. Где болит?<textarea rows={3} value={form.message} onChange={event => setForm({ ...form, message: event.target.value })} /></label>
    <button className="studio-button" type="submit">Отправить бриф →</button>
    <p className="brief-status" role="status">{prepared ? "Откроется почтовое приложение с заполненным брифом. Отправьте письмо, чтобы мы получили заявку." : "Бриф откроется в вашем почтовом приложении."}</p>
  </form>;
}

export default function RemainingSections() {
  const root = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const media = gsap.matchMedia();
    media.add("(prefers-reduced-motion: no-preference)", () => {
      const title = root.current!.querySelector<HTMLElement>(".studio-contact h2")!;
      const wave = root.current!.querySelector("feDisplacementMap")!;
      const blur = root.current!.querySelector("feGaussianBlur")!;
      const strength = window.innerWidth < 760 ? 22 : 56;
      gsap.timeline({
        scrollTrigger: {
          trigger: title, start: "top 98%", end: "top 62%", scrub: true,
          onToggle: self => { title.style.filter = self.isActive ? "url(#contact-wave)" : ""; },
          onRefresh: self => { title.style.filter = self.isActive ? "url(#contact-wave)" : ""; },
        },
      })
        .fromTo(wave, { attr: { scale: strength } }, { attr: { scale: 0 }, ease: "power2.out" }, 0)
        .fromTo(blur, { attr: { stdDeviation: 3 } }, { attr: { stdDeviation: 0 } }, 0)
        .from(title, { opacity: .18, y: 24, ease: "power2.out" }, 0);
      const reveal = (selector: string, from: gsap.TweenVars) => {
        root.current!.querySelectorAll(selector).forEach(element => {
          gsap.from(element, { ...from, ease: "none", scrollTrigger: {
            trigger: element, start: "top bottom", end: "top 56%", scrub: true,
          } });
        });
      };
      reveal(".service-panel", { scale: .93, rotation: -2 });
      reveal(".business-scanner", { clipPath: "inset(0 10% round 36px)" });
      reveal(".studio-work h2", { xPercent: -8, skewX: -10 });
      reveal(".studio-results strong", { rotationX: -80, transformOrigin: "bottom" });
      root.current?.querySelectorAll("[data-reveal]").forEach(element => {
        gsap.from(element, { y: 36, opacity: 0, duration: .9, ease: "expo.out", scrollTrigger: { trigger: element, start: "top 92%", once: true } });
      });
    return () => { title.style.filter = ""; };
    }, root);
    return () => media.revert();
  }, []);

  return <div ref={root} className="remaining-sections">
    <section id="services" className="studio-services gut section-space">
      <header className="section-intro" data-reveal>
        <h2>Что мы<br /><span>умеем делать</span></h2>
        <p>Не «услуги списком», а четыре цеха одной фабрики. Каждый проект проходит минимум через два — поэтому бренд не расходится с сайтом, а продукт не молчит.</p>
      </header>
      <div className="service-stack">{SERVICES.map(service => <article className="service-panel" key={service.title}>
        <h3>{service.title}</h3><p>{service.desc}</p>
        <ul>{service.tags.map(tag => <li key={tag}>{tag}</li>)}</ul>
      </article>)}</div>
    </section>
    <section id="audit" className="studio-audit gut section-space">
      <header className="section-intro" data-reveal>
        <h2>Находим<br /><em>уязвимости.</em><br />Чиним в корне</h2>
        <p>Большинство студий рисуют поверх болезни. Мы сначала ставим диагноз: подключаемся к цифрам, допрашиваем воронку и показываем, где бизнес кровоточит деньгами. А потом — прорабатываем каждую уязвимость до результата в P&amp;L. Это и есть 611 / Аудит.</p>
      </header>
      <div className="vulnerability-grid">{VULNERABILITIES.map(item => <article key={item.id} data-reveal>
        <h3>{item.title}</h3><p>{item.desc}</p><ul>{item.symptoms.map(symptom => <li key={symptom}>{symptom}</li>)}</ul>
      </article>)}</div>
      <div className="audit-numbers"><p><strong>23</strong> аудита за 12 мес</p><p><strong>×3.2</strong> средний рост</p></div>
      <Scanner />
      <div className="audit-process">{AUDIT_STEPS.map(step => <article key={step.n} data-reveal>
        <span className="label">{step.time}</span><h3>{step.title}</h3><p>{step.desc}</p>
      </article>)}</div>
      <div className="audit-followup"><h3>Повторный рентген — бесплатно</h3><p>Мы отвечаем за результат цифрами, а не презентациями. Не выросло — дорабатываем за свой счёт.</p><a href="#contact">Зафиксировать слот ↗</a></div>
    </section>
    <section id="work" className="studio-work gut section-space">
      <header className="section-intro" data-reveal><h2>Запечатанные<br /><span>кейсы</span></h2></header>
      <ProjectScene />
    </section>
    <footer id="contact" className="studio-contact gut section-space">
      <div className="studio-results" data-reveal>
        {[["48+", "проектов shipped"], ["7", "лет вскрываем рынки"], ["3.2×", "средний рост метрик"], ["12", "отраслей — от заводов до P2P"]].map(([value, label]) => <p key={label}><strong>{value}</strong><span>{label}</span></p>)}
      </div>
      <blockquote className="studio-testimonial" data-reveal><p>«611 — единственные, кто пришёл не с мудбордом, а с калькулятором. Сначала показали, где мы теряем деньги. Потом всё починили.»</p><cite>— CEO, промышленный холдинг · NDA</cite></blockquote>
      <svg width="0" height="0" aria-hidden="true" style={{ position: "absolute" }}>
        <defs><filter id="contact-wave" x="-10%" y="-40%" width="120%" height="180%">
          <feTurbulence type="fractalNoise" baseFrequency=".006 .032" numOctaves="1" seed="11" result="wave" />
          <feDisplacementMap in="SourceGraphic" in2="wave" scale="0" xChannelSelector="R" yChannelSelector="G" />
          <feGaussianBlur stdDeviation="0" />
        </filter></defs>
      </svg>
      <h2>Вскроем<span>?</span></h2>
      <div className="contact-layout">
        <div className="studio-contacts"><a href="mailto:hello@611.su">hello@611.su ↗</a><a href="https://t.me/studio611" target="_blank" rel="noreferrer">@studio611 ↗</a></div>
        <Brief />
      </div>
      <div className="studio-colophon"><span>611®</span><a href="#top">Наверх ↑</a></div>
    </footer>
  </div>;
}
