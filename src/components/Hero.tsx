import "./hero.css";

export default function Hero({ started }: { started: boolean }) {
  return (
    <section id="top" data-header-theme="dark" className="studio-hero gut" aria-labelledby="hero-title">
      <div className="studio-hero__mast">
        <p className="label">независимая студия — est. 2019</p>
        <p className="label">web · product · brand · sound · audit</p>
      </div>
      <div className="studio-hero__mark" data-started={started} aria-label="611">611</div>
      <div className="studio-hero__foot">
        <h1 id="hero-title">
          Студия, которая<br />
          <span>находит уязвимости</span><br />
          и делает <em>деньги</em>
        </h1>
        <div className="studio-hero__brief">
          <p>Мы проектируем бренды, сайты и продукты. А перед этим — вскрываем бизнес: воронку, позиционирование, экономику. Никакой магии. Только рентген и инженерия.</p>
          <div className="studio-hero__links">
            <a href="#contact">Запустить рентген</a>
            <a href="#work">Запечатанные кейсы →</a>
          </div>
        </div>
      </div>
    </section>
  );
}
