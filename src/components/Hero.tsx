import "./hero.css";

export default function Hero({ started }: { started: boolean }) {
  return (
    <section id="top" data-header-theme="light" className="hero-sheet gut" aria-labelledby="hero-title">
      <div className="hero-dateline label">
        <span>независимая студия — est. 2019</span>
        <span>web · product · brand · sound · audit</span>
      </div>
      <div className="hero-spread">
        <div className="hero-story">
          <p className="label hero-audit">● доступен аудит — 3 дня</p>
          <h1 id="hero-title">Студия, которая<br />находит уязвимости<br />и делает <em>деньги</em></h1>
          <p className="hero-lead">Мы проектируем бренды, сайты и продукты. А перед этим — вскрываем бизнес: воронку, позиционирование, экономику. Никакой магии. Только рентген и инженерия.</p>
          <div className="hero-actions">
            <a href="#contact">Запустить рентген</a>
            <a href="#work">Запечатанные кейсы →</a>
          </div>
        </div>
        <figure className="hero-film">
          <div className="hero-negative" aria-hidden="true">
            <b>611</b><i className={started ? "scan is-ready" : "scan"} />
          </div>
          <figcaption className="label">бизнес-консалтинг внутри студии</figcaption>
        </figure>
      </div>
    </section>
  );
}
