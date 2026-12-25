import { useEffect, useRef } from "react";
import type { PointerEvent } from "react";
import mark from "../assets/team-mark-black.png";
import vitaly from "../assets/team-vitaly-black.png";
import "./team-cards.css";

function Card({ name, photo }: { name: string; photo: string }) {
  const anchor = useRef<HTMLDivElement>(null);
  const card = useRef<HTMLDivElement>(null);
  const cord = useRef<SVGLineElement>(null);
  const state = useRef({ x: 0, y: 220, vx: 0, vy: 0, targetX: 0, targetY: 220, dragging: false, offsetX: 0, offsetY: 0 });

  useEffect(() => {
    let frame = 0;
    let previous = performance.now();
    let accumulator = 0;
    const step = 1 / 120;
    const tick = (now: number) => {
      accumulator += Math.min((now - previous) / 1000, .05);
      previous = now;
      const s = state.current;
      while (accumulator >= step) {
        const length = Math.max(1, Math.hypot(s.x, s.y));
        // Gravity and a tension-only elastic cord. Rest length balances at 220px.
        const tension = Math.max(0, length - 180) * 24;
        let ax = -tension * s.x / length - 1.8 * s.vx;
        let ay = 960 - tension * s.y / length - 1.8 * s.vy;
        if (s.dragging) {
          ax += (s.targetX - s.x) * 180 - s.vx * 22;
          ay += (s.targetY - s.y) * 180 - s.vy * 22;
        }
        s.vx += ax * step;
        s.vy += ay * step;
        s.x += s.vx * step;
        s.y += s.vy * step;
        accumulator -= step;
      }
      if (card.current) card.current.style.transform = `translate(${s.x}px, ${s.y}px) rotate(${-Math.atan2(s.x, s.y)}rad)`;
      cord.current?.setAttribute("x2", String(s.x));
      cord.current?.setAttribute("y2", String(s.y));
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    const release = () => { state.current.dragging = false; };
    window.addEventListener("blur", release);
    return () => { cancelAnimationFrame(frame); window.removeEventListener("blur", release); };
  }, []);

  const move = (event: PointerEvent<HTMLDivElement>) => {
    const s = state.current;
    const rect = anchor.current?.getBoundingClientRect();
    if (!s.dragging || !rect) return;
    s.targetX = Math.max(-rect.width * .8, Math.min(rect.width * .8, event.clientX - rect.left - rect.width / 2 - s.offsetX));
    s.targetY = Math.max(70, Math.min(370, event.clientY - rect.top - s.offsetY));
  };
  return (
    <div ref={anchor} className="team-anchor">
      <svg className="team-cord" aria-hidden="true"><line ref={cord} x1="0" y1="0" x2="0" y2="220" /></svg>
      <div ref={card} className="team-card" role="group" aria-label={name}
        onPointerDown={(event) => {
          if (event.pointerType === "mouse" && event.button !== 0) return;
          const rect = anchor.current!.getBoundingClientRect();
          const s = state.current;
          s.offsetX = event.clientX - rect.left - rect.width / 2 - s.x;
          s.offsetY = event.clientY - rect.top - s.y;
          s.targetX = s.x; s.targetY = s.y; s.dragging = true;
          event.currentTarget.setPointerCapture(event.pointerId);
        }}
        onPointerMove={move}
        onPointerUp={() => { state.current.dragging = false; }}
        onPointerCancel={() => { state.current.dragging = false; }}
        onLostPointerCapture={() => { state.current.dragging = false; }}>
        <img src={photo} alt={name} draggable={false} />
        <p>{name}</p>
      </div>
    </div>
  );
}

export default function TeamCards() {
  return <section className="team-section gut" aria-label="Команда">
    <div className="team-hangers">
      <Card name="Виталий Корепанов" photo={vitaly} />
      <Card name="Марк Ажусин" photo={mark} />
    </div>
    <p className="team-hint">Потяните карточку и отпустите</p>
  </section>;
}
