import { useLayoutEffect, useId, useRef } from "react";
import { clamp, makeLanyard } from "./lanyard";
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
  useLayoutEffect(() => {
    const host = anchor.current!;
    const badge = card.current!;
    const paths = cord.current!.querySelectorAll<SVGPathElement>("path");
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    const side = serial.endsWith("1") ? 1 : -1;
    let width = badge.offsetWidth;
    let rig = makeLanyard(width, side);
    let visible = false, entered = false;
    let frame = 0, previous = 0, accumulator = 0;
    const dt = 1 / 120;
    let tx = 0, ty = 0, lx = 0, ly = 0;
    let pointer: number | null = null;
    let offsetX = 0, offsetY = 0;

    function render() {
      const { body, rotation, straps } = rig;
      badge.style.transform = `translate3d(${body.x}px,${body.y}px,0) rotate(${rotation.roll}rad) perspective(900px) rotateY(${rotation.yaw}deg) rotateX(${rotation.pitch}deg)`;
      // A fixed softbox reflects across the laminate as the surface normal turns.
      const tilt = rotation.yaw / 45;
      badge.style.setProperty("--reflection-x", (17 - tilt * 86 + rotation.roll * 24).toFixed(1) + "%");
      badge.style.setProperty("--reflection-y", (8 + rotation.pitch * 4).toFixed(1) + "%");
      badge.style.setProperty("--rim", (Math.abs(tilt) * .22 + .18).toFixed(2));
      badge.style.setProperty("--thickness", (-tilt * 3).toFixed(2) + "px");
      straps.forEach((strap, i) => {
        const d = strap.path();
        paths[2 * i].setAttribute("d", d);
        paths[2 * i + 1].setAttribute("d", d);
      });
    }

    function tick(now: number) {
      frame = 0;
      const elapsed = clamp((now - previous) / 1000, 0, .05);
      previous = now;
      accumulator += elapsed;
      const follow = 1 - Math.exp(-16 * elapsed);
      lx += (tx - lx) * follow;
      ly += (ty - ly) * follow;
      while (accumulator >= dt) {
        rig.step(dt, lx, ly, reduced.matches);
        accumulator -= dt;
      }
      render();
      if (!rig.settled() || Math.abs(tx - lx) + Math.abs(ty - ly) > .002) {
        frame = requestAnimationFrame(tick);
      }
    }

    function wake() {
      if (frame || !visible) return;
      previous = performance.now();
      frame = requestAnimationFrame(tick);
    }

    function press(event: PointerEvent) {
      if (event.button !== 0 || pointer !== null) return;
      const rect = host.getBoundingClientRect();
      pointer = event.pointerId;
      badge.setPointerCapture(pointer);
      offsetX = event.clientX - rect.left - rect.width / 2 - rig.body.x;
      offsetY = event.clientY - rect.top - rig.body.y;
      rig.grip.x = rig.body.x;
      rig.grip.y = rig.body.y;
      rig.grip.active = true;
      wake();
    }
    function move(event: PointerEvent) {
      if (pointer !== null && event.pointerId !== pointer) return;
      const rect = host.getBoundingClientRect();
      const x = event.clientX - rect.left - rect.width / 2;
      const y = event.clientY - rect.top;
      if (!reduced.matches) {
        tx = clamp((x - rig.body.x) * 2 / width, -1, 1);
        ty = clamp((y - rig.body.y - 34) * 2 / badge.offsetHeight - 1, -1, 1);
      }
      if (rig.grip.active) {
        const reach = Math.min(width * .85, rect.width * .58);
        const outer = Math.max(10, (rect.width - width) * .5 + 8);
        rig.grip.x = clamp(x - offsetX, side === 1 ? -outer : -reach, side === 1 ? reach : outer);
        rig.grip.y = clamp(y - offsetY, rig.drop * .46, rig.drop + width * .36);
      }
      wake();
    }
    function neutral() {
      tx = ty = 0;
      wake();
    }
    function release() {
      pointer = null;
      rig.grip.active = false;
      neutral();
    }

    const resize = new ResizeObserver(() => {
      if (width === badge.offsetWidth) return;
      width = badge.offsetWidth;
      rig = makeLanyard(width, side);
      release();
      render();
    });
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (!visible) {
        cancelAnimationFrame(frame);
        frame = 0;
        return;
      }
      if (!entered && !reduced.matches) {
        rig.body.vx = width * (side === 1 ? .44 : -.29);
      }
      entered = true;
      wake();
    });
    render();
    resize.observe(badge);
    observer.observe(host);
    badge.addEventListener("pointerdown", press);
    badge.addEventListener("pointermove", move);
    badge.addEventListener("pointerleave", neutral);
    badge.addEventListener("lostpointercapture", release);
    window.addEventListener("blur", release);
    return () => {
      badge.removeEventListener("pointerdown", press);
      badge.removeEventListener("pointermove", move);
      badge.removeEventListener("pointerleave", neutral);
      badge.removeEventListener("lostpointercapture", release);
      window.removeEventListener("blur", release);
      cancelAnimationFrame(frame);
      resize.disconnect();
      observer.disconnect();
    };
  }, [serial]);

  return (
    <div ref={anchor} className="team-anchor">
      <svg className="team-cord" aria-hidden="true">
        <defs>
          <pattern id={textureId} width="4" height="4" patternUnits="userSpaceOnUse">
            <rect width="4" height="4" fill="#292b2c" />
            <path d="M-1 1l2-2 M0 4l4-4 M3 5l2-2" stroke="#565858" strokeWidth=".8" />
            <path d="M0 1h4 M0 3h4" stroke="#121516" strokeWidth=".6" />
          </pattern>
        </defs>
        <g ref={cord}>
          {[0, 1].map(i => <g key={i} opacity={i ? 1 : .82}>
            <path className="team-cord__edge" />
            <path className="team-cord__weave" stroke={`url(#${textureId})`} />
          </g>)}
        </g>
      </svg>
      <div ref={card} className="team-card" role="group" aria-label={name}>
        <svg className="team-card__clip" viewBox="0 0 36 54" aria-hidden="true">
          <defs>
            <linearGradient id={textureId + "metal"}>
              <stop stopColor="#474b4c" />
              <stop offset=".22" stopColor="#e2e2de" />
              <stop offset=".47" stopColor="#777b79" />
              <stop offset=".64" stopColor="#414444" />
              <stop offset=".88" stopColor="#c8ceca" />
              <stop offset="1" stopColor="#686b69" />
            </linearGradient>
          </defs>
          <rect x="6" y="1" width="24" height="12" rx="2" fill="#191b1b" stroke="#505251" />
          <path d="M8 5h20" stroke="#83817b" strokeDasharray="2 2" strokeWidth=".8" />
          <g stroke={`url(#${textureId}metal)`} fill="none" strokeWidth="3">
            <path d="M6 9H4Q2 9 4 13L12 21Q18 26 24 21L32 13Q34 9 30 9Z"/>
            <path d="M18 29C7 30 10 47 18 48C26 48 26 42 25 38L21 31Z"/>
          </g>
          <g fill={`url(#${textureId}metal)`}>
            <rect x="14" y="20" width="8" height="11" rx="3" />
            <rect x="12" y="24" width="12" height="5" rx="2" />
            <path d="M20 29L29 31L28 34L23 34Z" />
          </g>
        </svg>
        <span className="team-card__slot" aria-hidden="true" />
        <div className="badge-photo"><img src={photo} alt={name} loading="lazy" decoding="async" draggable={false} /></div>
        <p>{name}</p>
        <div className="badge-code"><b>611</b><div><Barcode serial={serial} /><small>{serial}</small></div></div>
      </div>
    </div>
  );
}

export default function TeamCards() {
  return <section id="team" className="team-section gut" aria-label="Команда">
    <div className="team-hangers">
      <Card serial="61102601" name="Виталий Корепанов" photo={vitaly} />
      <Card serial="61102602" name="Марк Ажусин" photo={mark} />
    </div>
    <p className="team-hint">Потяните карточку и отпустите</p>
  </section>;
}
