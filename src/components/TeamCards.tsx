import { useEffect, useId, useRef } from "react";
import type { PointerEvent } from "react";
import mark from "../assets/team-mark-studio.png";
import vitaly from "../assets/team-vitaly-editorial.png";
import "./team-cards.css";

// Interleaved 2 of 5: each pair encodes bars and spaces, with quiet zones.
function Barcode({ serial }: { serial: string }) {
  const digits = ["11221","21112","12112","22111","11212","21211","12211","11122","21121","12121"];
  let widths = "1111";
  for (let i = 0; i < serial.length; i += 2) {
    const bars = digits[Number(serial[i])];
    const spaces = digits[Number(serial[i + 1])];
    for (let j = 0; j < 5; j++) widths += bars[j] + spaces[j];
  }
  let x = 10;
  const stripes = [...(widths + "211")].map((width, i) => {
    const start = x;
    x += Number(width);
    return i % 2 ? null : <rect key={i} x={start} width={width} height="16" />;
  });
  return <svg aria-hidden="true" viewBox={`0 0 ${x + 10} 16`} preserveAspectRatio="none">{stripes}</svg>;
}

function Card({ name, photo, serial }: { name: string; photo: string; serial: string }) {
  const anchor = useRef<HTMLDivElement>(null);
  const card = useRef<HTMLDivElement>(null);
  const cord = useRef<SVGGElement>(null);
  const textureId = useId().replace(/:/g, "");
  const state = useRef({ x: 0, y: 220, vx: 0, vy: 0, targetX: 0, targetY: 220, dragging: false, offsetX: 0, offsetY: 0 });

  useEffect(() => {
    let frame = 0;
    const paths = cord.current!.querySelectorAll("path");
    let resting = 0;
    const wake = () => {
      resting = 0;
      if (!frame && visible) {
        previous = performance.now();
        frame = requestAnimationFrame(tick);
      }
    };
    const badge = card.current!;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    let tx = 0, ty = 0, lx = 0, ly = 0;
    const aim = (event: globalThis.PointerEvent) => {
      if (reduced.matches) return;
      const rect = badge.getBoundingClientRect();
      tx = Math.max(-1, Math.min(1, 2 * (event.clientX - rect.left) / rect.width - 1));
      ty = Math.max(-1, Math.min(1, 2 * (event.clientY - rect.top) / rect.height - 1));
      wake();
    };
    const neutral = () => { tx = ty = 0; wake(); };
    badge.addEventListener("pointermove", aim);
    badge.addEventListener("pointerleave", neutral);
    badge.addEventListener("lostpointercapture", neutral);
    badge.addEventListener("pointerdown", wake);
    let previous = performance.now();
    let accumulator = 0;
    const step = 1 / 120;
    const nodes = Array.from({ length: 11 }, (_, i) => ({ x: 0, y: i * 22, px: 0, py: i * 22 }));
    const side = serial.endsWith("1") ? 1 : -1;
    let origin = 0;
    const resize = new ResizeObserver(([entry]) => {
      origin = side * entry.contentRect.width / 2;
      wake();
    });
    resize.observe(anchor.current!);
    let yaw = 0, spin = 0;
    let angle = 0;
    let angularVelocity = 0;
    let visible = false;
    let entered = false;
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) wake();
      else { cancelAnimationFrame(frame); frame = 0; }
      if (visible && !entered) {
        entered = true;
        if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
          state.current.vx = name.startsWith("Марк") ? -170 : 190;
          angularVelocity = .2;
        }
      }
    });
    if (anchor.current) observer.observe(anchor.current);
    const tick = (now: number) => {
      frame = 0;
      const dt = Math.min((now - previous) / 1000, .05);
      accumulator += dt;
      const follow = 1 - Math.exp(-16 * dt);
      lx += (tx - lx) * follow;
      ly += (ty - ly) * follow;
      previous = now;
      const s = state.current;
      while (accumulator >= step) {
        const length = Math.max(1, Math.hypot(s.x, s.y));
        // Gravity and a tension-only elastic cord. Rest length balances at 220px.
        const stretch = Math.max(0, length - 200);
        const radialSpeed = (s.x * s.vx + s.y * s.vy) / length;
        const tension = stretch > 0
          ? Math.max(0, stretch * 48 + 5 * radialSpeed + .12 * Math.max(0, stretch - 46) ** 2)
          : 0;
        let ax = -tension * s.x / length - 1.8 * s.vx;
        let ay = 960 - tension * s.y / length - 1.8 * s.vy;
        if (s.dragging) {
          ax += (s.targetX - s.x) * 1800 - s.vx * 75;
          ay += (s.targetY - s.y) * 1800 - s.vy * 75;
        }
        s.vx += ax * step;
        s.vy += ay * step;
        s.x += s.vx * step;
        s.y += s.vy * step;
        angularVelocity += (-30 * (angle + Math.atan2(s.x, Math.max(70, s.y))) - 2.6 * angularVelocity - Math.max(-3200, Math.min(3200, ax)) * .003) * step;
        angle += angularVelocity * step;
        const targetYaw = reduced.matches ? 0 : side * 9 + lx * 32 + Math.max(-38, Math.min(38, s.vx * .06 + s.x * .1));
        spin += ((targetYaw - yaw) * 105 - spin * 12) * step;
        yaw += spin * step;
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
        const segment = Math.max(200, Math.hypot(s.x, s.y)) / (nodes.length - 1);
        const tip = nodes[nodes.length - 1];
        tip.x = s.x;
        tip.y = s.y;
        for (let pass = 0; pass < 6; pass++) {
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
      if (card.current) card.current.style.transform = `translate(${s.x}px, ${s.y}px) rotate(${angle}rad) perspective(850px) rotateY(${yaw}deg) rotateX(${-ly * 14}deg)`;
      badge.style.setProperty("--light-x", (50 + lx * 47).toFixed(1) + "%");
      badge.style.setProperty("--light-y", (50 + ly * 47).toFixed(1) + "%");
      card.current?.style.setProperty("--shine", Math.max(-85, Math.min(85, yaw * 1.5 + angle * 95 + s.x * .45 + s.vx * .025)).toFixed(1) + "%");
      // Project the moving rope onto two straps sharing a concealed top anchor.
      for (const branch of [-1, 1]) {
        let d = `M${origin},0`;
        let px = origin, py = 0;
        for (let i = 1; i < nodes.length; i++) {
          const t = i / (nodes.length - 1);
          const spread = Math.min(42, Math.abs(origin) * .24) * Math.sin(Math.PI * t);
          const x = nodes[i].x + origin * (1 - t) + branch * spread * Math.cos(yaw * Math.PI / 180);
          const y = nodes[i].y;
          d += ` Q${px},${py} ${(px+x)/2},${(py+y)/2}`;
          px = x;
          py = y;
        }
        d += ` L${s.x},${s.y}`;
        const index = branch === -1 ? 0 : 2;
        paths[index].setAttribute("d", d);
        paths[index + 1].setAttribute("d", d);
      }
      const quiet = Math.abs(spin) < .15 && Math.abs(tx - lx) + Math.abs(ty - ly) < .002 && !s.dragging && Math.abs(s.x) + Math.abs(s.y - 220) +
        Math.abs(s.vx) + Math.abs(s.vy) + 100 * Math.abs(angularVelocity) < .3;
      resting = quiet ? resting + 1 : 0;
      if (resting < 12) frame = requestAnimationFrame(tick);
    };
    const release = () => { state.current.dragging = false; };
    window.addEventListener("blur", release);
    return () => {
      badge.removeEventListener("pointermove", aim);
      badge.removeEventListener("pointerleave", neutral);
      badge.removeEventListener("lostpointercapture", neutral);
      cancelAnimationFrame(frame); resize.disconnect(); observer.disconnect(); badge.removeEventListener("pointerdown", wake); window.removeEventListener("blur", release); };
  }, [name, serial]);

  const move = (event: PointerEvent<HTMLDivElement>) => {
    const s = state.current;
    if (!s.dragging) return;
    const rect = anchor.current?.getBoundingClientRect();
    if (!rect) return;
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
          {[0, 1].map(i => <g key={i} opacity={i ? 1 : .78}>
          <path className="team-cord__edge" d="M0,0 L0,220" />
          <path className="team-cord__weave" d="M0,0 L0,220" stroke={`url(#${textureId})`} />
          </g>)}
        </g>
      </svg>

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
        <div className="badge-photo"><img src={photo} alt={name} loading="lazy" decoding="async" draggable={false} /></div>
        <p>{name}</p>
        <div className="badge-code"><b>611</b><div><Barcode serial={serial} /><small>{serial}</small></div></div>
      </div>
    </div>
  );
}

export default function TeamCards() {
  return <section className="team-section gut" aria-label="Команда">
    <div className="team-hangers">
      <Card serial="61102601" name="Виталий Корепанов" photo={vitaly} />
      <Card serial="61102602" name="Марк Ажусин" photo={mark} />
    </div>
    <p className="team-hint">Потяните карточку и отпустите</p>
  </section>;
}
