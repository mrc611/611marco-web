import { useEffect, useId, useRef } from "react";
import type { PointerEvent } from "react";
import mark from "../assets/team-mark-editorial.png";
import vitaly from "../assets/team-vitaly-editorial.png";
import "./team-cards.css";

function Card({ name, photo }: { name: string; photo: string }) {
  const anchor = useRef<HTMLDivElement>(null);
  const card = useRef<HTMLDivElement>(null);
  const cord = useRef<SVGGElement>(null);
  const textureId = useId().replace(/:/g, "");
  const state = useRef({ x: 0, y: 220, vx: 0, vy: 0, targetX: 0, targetY: 220, dragging: false, offsetX: 0, offsetY: 0 });

  useEffect(() => {
    let frame = 0;
    let previous = performance.now();
    let accumulator = 0;
    const step = 1 / 120;
    const nodes = Array.from({ length: 11 }, (_, i) => ({ x: 0, y: i * 22, px: 0, py: i * 22 }));
    let angle = 0;
    let angularVelocity = 0;
    let visible = false;
    let entered = false;
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible && !entered) {
        entered = true;
        if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
          state.current.vx = name.startsWith("Марк") ? -55 : 70;
          angularVelocity = .2;
        }
      }
    });
    if (anchor.current) observer.observe(anchor.current);
    const tick = (now: number) => {
      if (!visible) { previous = now; frame = requestAnimationFrame(tick); return; }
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
        angularVelocity += (-30 * (angle + Math.atan2(s.x, s.y)) - 2.6 * angularVelocity - ax * .003) * step;
        angle += angularVelocity * step;
        // Verlet rope particles carry the wave between fixed anchor and weighted badge.
        for (let i = 1; i < nodes.length - 1; i++) {
          const node = nodes[i];
          const x = node.x;
          const y = node.y;
          node.x += (node.x - node.px) * .985;
          node.y += (node.y - node.py) * .985 + 600 * step * step;
          node.px = x;
          node.py = y;
        }
        const segment = Math.max(220, Math.hypot(s.x, s.y) * 1.005) / (nodes.length - 1);
        for (let pass = 0; pass < 10; pass++) {
          Object.assign(nodes[0], { x: 0, y: 0 });
          Object.assign(nodes[nodes.length - 1], { x: s.x, y: s.y });
          for (let i = 0; i < nodes.length - 1; i++) {
            const a = nodes[i];
            const b = nodes[i + 1];
            const dx = b.x - a.x;
            const dy = b.y - a.y;
            const distance = Math.max(.001, Math.hypot(dx, dy));
            const correction = (distance - segment) / distance;
            const aWeight = i === 0 ? 0 : 1;
            const bWeight = i === nodes.length - 2 ? 0 : 1;
            const weight = aWeight + bWeight;
            a.x += dx * correction * aWeight / weight;
            a.y += dy * correction * aWeight / weight;
            b.x -= dx * correction * bWeight / weight;
            b.y -= dy * correction * bWeight / weight;
          }
        }
        accumulator -= step;
      }
      if (card.current) card.current.style.transform = `translate(${s.x}px, ${s.y}px) rotate(${angle}rad)`;
      const path = nodes.reduce((d, node, i) => i === 0 ? "M0,0" : `${d} Q${nodes[i - 1].x},${nodes[i - 1].y} ${(nodes[i - 1].x + node.x) / 2},${(nodes[i - 1].y + node.y) / 2}`, "") + ` L${s.x},${s.y}`;
      cord.current?.querySelectorAll("path").forEach((element) => element.setAttribute("d", path));
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    const release = () => { state.current.dragging = false; };
    window.addEventListener("blur", release);
    return () => { cancelAnimationFrame(frame); observer.disconnect(); window.removeEventListener("blur", release); };
  }, [name]);

  const move = (event: PointerEvent<HTMLDivElement>) => {
    const s = state.current;
    const rect = anchor.current?.getBoundingClientRect();
    if (!s.dragging || !rect) return;
    s.targetX = Math.max(-rect.width * .8, Math.min(rect.width * .8, event.clientX - rect.left - rect.width / 2 - s.offsetX));
    s.targetY = Math.max(70, Math.min(370, event.clientY - rect.top - s.offsetY));
  };
  return (
    <div ref={anchor} className="team-anchor">
      <svg className="team-cord" aria-hidden="true">
        <defs>
          <pattern id={textureId} width="4" height="6" patternUnits="userSpaceOnUse">
            <rect width="4" height="6" fill="#252829" />
            <path d="M0 1h4 M0 4h4" stroke="#414747" strokeWidth=".6" />
          </pattern>
        </defs>
        <g ref={cord}>
          <path className="team-cord__edge" d="M0,0 L0,220" />
          <path className="team-cord__weave" d="M0,0 L0,220" stroke={`url(#${textureId})`} />
        </g>
      </svg>
      <span className="team-anchor__mount" aria-hidden="true" />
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
        <span className="team-card__clip" aria-hidden="true" />
        <span className="team-card__slot" aria-hidden="true" />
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
