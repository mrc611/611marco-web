import w1 from "./assets/work-01.jpg";
import w2 from "./assets/work-02.jpg";
import w3 from "./assets/work-03.jpg";
import w4 from "./assets/work-04.jpg";
import w5 from "./assets/work-05.jpg";
import w6 from "./assets/work-06.jpg";
import studio from "./assets/studio.jpg";

export const STUDIO_IMAGE = studio;

export type Project = {
  id: string;
  title: string;
  year: string;
  role: string;
  blurb: string;
  image: string;
};

export const PROJECTS: Project[] = [
  {
    id: "sonar-os",
    title: "Sonar OS",
    year: "2026",
    role: "Web · Product",
    blurb: "Панель управления модульным синтезатором: реальный сигнал, WebGL-визуализация, нулевая задержка.",
    image: w1,
  },
  {
    id: "kiosk611",
    title: "Kiosk611",
    year: "2025",
    role: "Brand · Web",
    blurb: "Айдентика сети городских киосков: шрифт, упаковка и сайт на 40 макетов дизайн-системы.",
    image: w2,
  },
  {
    id: "bassline-atlas",
    title: "Bassline Atlas",
    year: "2025",
    role: "Sound · Web",
    blurb: "Интерактивная карта басовых линий: аудио-реактивный атлас, 120 треков, живой спектр.",
    image: w3,
  },
  {
    id: "grotesk-terminal",
    title: "Grotesk Terminal",
    year: "2024",
    role: "Brand · Web",
    blurb: "Сайт шрифтовой студии: табличные начертания, живое превью и конструктор лицензий.",
    image: w4,
  },
  {
    id: "nocturne",
    title: "Nocturne",
    year: "2024",
    role: "Product",
    blurb: "Приложение для ночной съёмки: тёмный интерфейс, жесты, оффлайн-поток без компромиссов.",
    image: w5,
  },
  {
    id: "field-recorder",
    title: "Field Recorder",
    year: "2023",
    role: "Product · Sound",
    blurb: "Прошивка и интерфейс полевого рекордера: 4 канала, тач-контролы, 18 часов автономности.",
    image: w6,
  },
];

export const SERVICES = [
  { n: "01", name: "web", ru: "интерфейсы и сайты" },
  { n: "02", name: "product", ru: "продукт и UX" },
  { n: "03", name: "brand", ru: "айдентика" },
  { n: "04", name: "sound", ru: "звук и музыка" },
  { n: "05", name: "motion", ru: "анимация" },
  { n: "06", name: "systems", ru: "дизайн-системы" },
];

export const NAV = [
  { label: "Work", target: "#work" },
  { label: "Studio", target: "#studio" },
  { label: "Contact", target: "#contact" },
];

export const LINKS = [
  { label: "Email", value: "hi@611marco.studio", href: "mailto:hi@611marco.studio" },
  { label: "Telegram", value: "@611marco", href: "https://t.me/611marco" },
  { label: "GitHub", value: "611marco", href: "https://github.com/611marco" },
  { label: "Instagram", value: "@611marco", href: "https://instagram.com/611marco" },
  { label: "SoundCloud", value: "611marco", href: "https://soundcloud.com/611marco" },
];
