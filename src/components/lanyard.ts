// Units are CSS pixels and seconds. The two straps pull on a common swivel.
const gravity = 2050;
const stiffness = 84;
const segments = 9;

export const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v));

function makeStrap(start: number, drop: number) {
  const loaded = Math.hypot(start, drop);
  // The vertical components of the two tensions balance the badge at rest.
  const rest = loaded - gravity * loaded / (2 * drop * stiffness);
  const points = Array.from({ length: segments + 1 }, (_, i) => {
    const x = start * (1 - i / segments);
    const y = drop * i / segments;
    return { x, y, oldX: x, oldY: y };
  });

  function pull(body: Body) {
    const dx = body.x - start;
    const distance = Math.max(.01, Math.hypot(dx, body.y));
    const stretch = distance - rest;
    if (stretch <= 0) return;
    const speed = (dx * body.vx + body.y * body.vy) / distance;
    const tension = Math.max(0, stiffness * stretch + 8 * speed + .65 * Math.max(0, stretch - 28) ** 2);
    body.ax -= tension * dx / distance;
    body.ay -= tension * body.y / distance;
  }

  function step(x: number, y: number, dt: number) {
    const length = Math.hypot(x - start, y);
    const segment = Math.max(rest, length) / segments;
    const load = clamp((length - rest) / (loaded - rest), 0, 1);
    const tip = points[segments];
    tip.x = x;
    tip.y = y;
    for (let i = 1; i < segments; i++) {
      const p = points[i];
      const vx = (p.x - p.oldX) * .968;
      const vy = (p.y - p.oldY) * .968;
      p.oldX = p.x;
      p.oldY = p.y;
      p.x += vx;
      p.y += vy + gravity * dt * dt;
    }
    // Relax each strand independently. A loose strap folds under its own weight.
    for (let pass = 0; pass < 6; pass++) {
      for (let j = 0; j < segments; j++) {
        const i = pass % 2 ? j : segments - 1 - j;
        const a = points[i], b = points[i + 1];
        const dx = b.x - a.x, dy = b.y - a.y;
        // A fabric strap can't push its neighbours apart when compressed.
        const error = Math.max(0, 1 - segment / Math.max(.01, Math.hypot(dx, dy)));
        const correction = i === 0 || i === segments - 1 ? error : error * .5;
        if (i > 0) { a.x += dx * correction; a.y += dy * correction; }
        if (i < segments - 1) { b.x -= dx * correction; b.y -= dy * correction; }
      }
    }
    // Bending resistance rounds a slack fold. Under load the shortest path
    // between the neck and the swivel becomes the equilibrium shape.
    for (let i = 1; i < segments; i++) {
      const p = points[i], a = points[i - 1], b = points[i + 1];
      const t = i / segments;
      p.x += ((a.x + b.x) * .5 - p.x) * .055 + (start + (x - start) * t - p.x) * load * .06;
      p.y += ((a.y + b.y) * .5 - p.y) * .055 + (y * t - p.y) * load * .06;
    }
  }

  function path() {
    let d = `M${start},0`;
    for (let i = 1; i < segments; i++) {
      const a = points[i], b = points[i + 1];
      d += ` Q${a.x},${a.y} ${(a.x + b.x) / 2},${(a.y + b.y) / 2}`;
    }
    return d + ` L${points[segments].x},${points[segments].y}`;
  }
  return { pull, step, path };
}

type Body = { x: number; y: number; vx: number; vy: number; ax: number; ay: number };

export function makeLanyard(width: number, side: number) {
  const drop = width * .72 + 47 - side * 6;
  const halfSpan = width * .32;
  const straps = [makeStrap(-halfSpan, drop), makeStrap(halfSpan, drop)];
  const body = { x: 0, y: drop, vx: 0, vy: 0, ax: 0, ay: 0 };
  const rotation = { roll: 0, yaw: 0, pitch: 0 };
  const grip = { active: false, x: 0, y: drop };
  let rollSpeed = 0, yawSpeed = 0, pitchSpeed = 0;

  function step(dt: number, pointerX: number, pointerY: number, reduced: boolean) {
    const b = body;
    b.ax = -1.55 * b.vx;
    b.ay = gravity - 1.55 * b.vy;
    for (const strap of straps) strap.pull(b);
    if (grip.active) {
      b.ax += (grip.x - b.x) * 1650 - b.vx * 70;
      b.ay += (grip.y - b.y) * 1650 - b.vy * 70;
    }
    b.vx += b.ax * dt;
    b.vy += b.ay * dt;
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    for (const strap of straps) strap.step(b.x, b.y, dt);

    // The badge's centre of mass lags the swivel. Its twist decays separately.
    const acceleration = clamp(b.ax, -4000, 4000);
    rollSpeed += (acceleration / (width * 1.2) - 27 * Math.sin(rotation.roll) - 4 * rollSpeed) * dt;
    rotation.roll += rollSpeed * dt;
    const yaw = reduced ? 0 : clamp(side * 4 + pointerX * 31 + b.vx * .033, -55, 55);
    const pitch = reduced ? 0 : clamp(-pointerY * 10 - b.vy * .009, -14, 14);
    yawSpeed += ((yaw - rotation.yaw) * 94 - yawSpeed * 12) * dt;
    pitchSpeed += ((pitch - rotation.pitch) * 90 - pitchSpeed * 14) * dt;
    rotation.yaw += yawSpeed * dt;
    rotation.pitch += pitchSpeed * dt;
  }

  function settled() {
    return !grip.active && Math.abs(body.x) + Math.abs(body.y - drop) < .1 &&
      Math.abs(body.vx) + Math.abs(body.vy) < .3 &&
      Math.abs(rotation.roll) + Math.abs(rollSpeed) < .003 &&
      Math.abs(yawSpeed) + Math.abs(pitchSpeed) < .2;
  }
  return { body, straps, rotation, grip, drop, step, settled };
}
