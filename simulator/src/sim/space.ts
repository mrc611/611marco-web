import { sites, slot } from '../model'
import type { Game, Point } from '../model'
import { cityBlocked } from '../city/collision'

// The east roller gate of the hangar is removed: this is the clear opening
// through the hangar wall (z range around 7.45 m, x from the hall bound to
// the outer wall face).
export const GATE = { z: 7.45, half: 2.2, x: 16.4, outer: 18.35 }
function gatePassage(p: Point, r: number) {
  return p.x >= GATE.x - r - 0.05 && p.x <= GATE.outer + r && Math.abs(p.z - GATE.z) <= GATE.half - r
}

// Rounded-box overlap: distance from p to an axis-aligned footprint (b, w, h).
export function hits(p: Point, r: number, b: Point, w: number, h: number) {
  const dx = Math.max(0, Math.abs(p.x - b.x) - w)
  const dz = Math.max(0, Math.abs(p.z - b.z) - h)
  return dx * dx + dz * dz < r * r
}

export function blocked(g: Game, p: Point, r: number, fromRig = false) {
  const inHall = Math.abs(p.x) <= 16.4 - r && p.z >= -10 + r && p.z <= 16.4 - r
  if (!inHall) {
    // Outside the playable hall: either the removed gate opening through the
    // hangar wall, or the real city with its OSM building colliders.
    if (Math.abs(p.x) < GATE.outer + r && Math.abs(p.z) < GATE.outer + r) return !gatePassage(p, r)
    return cityBlocked(p.x, p.z, r)
  }
  if (Math.abs(p.x + 8) < 1.37 + r && p.z < -6 + r) return true
  if (p.z < -4 + r && Math.abs(p.x + 8) < 3.1 + r) {
    for (const sign of [-1, 1]) {
      const angle = sign * (g.doors ?? 0) * 4.701
      const dx = p.x + 8 - sign * 1.4, dz = p.z + 5.79
      const along = sign * (dz * Math.sin(angle) - dx * Math.cos(angle))
      const across = dz * Math.cos(angle) + dx * Math.sin(angle)
      if (along > -.1 - r && along < 1.45 + r && Math.abs(across) < .115 + r) return true
    }
  }
  if (hits(p, r, sites.table, .76, .59) || (!fromRig && hits(p, r, sites.rig, .84, .74))
      || hits(p, r, sites.supplies, 1.35, .6) || hits(p, r, sites.service, .68, 1.62)) return true
  if (g.pallets.some(b => b.place !== 'fork' && hits(p, r, b, .61, .51))) return true
  for (let i = 0; i < g.stored.length; i++) if (hits(p, r, slot(i), .63, .58)) return true
  return false
}

export function footBlocked(g: Game, p: Point) {
  const f = g.fork
  if (blocked(g, p, .29)) return true
  const dx = p.x - f.x, dz = p.z - f.z, c = Math.cos(f.yaw), s = Math.sin(f.yaw)
  const longitudinal = -dx * s - dz * c
  const lateral = Math.abs(dx * c - dz * s)
  return lateral < .98 && longitudinal > -1.42 && longitudinal < 1.35 ||
    longitudinal > 1 && longitudinal < 2.53 && lateral < (f.cargo ? .9 : .65)
}

// Oriented cargo footprint (pallet or finished big bag) sampled at its corners
// and centre. A single circle around the load let corners sink into walls and
// rack uprights while turning; four rounded corners track the real outline.
export function cargoBlocked(g: Game, center: Point, yaw: number, big: boolean) {
  const c = Math.cos(yaw), s = Math.sin(yaw)
  const ax = big ? .44 : .5, az = big ? .42 : .43
  // A filled big bag may only enter or leave the filling frame straight along
  // its open front corridor. Everywhere else the frame is solid to the load.
  const corridor = big && Math.abs(s) < .14 && Math.abs(center.x - sites.rig.x) < .15 &&
    center.z > sites.rig.z - .25 && center.z < sites.rig.z + 2.1
  for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1], [-1, 0], [1, 0], [0, -1], [0, 1], [0, 0]]) {
    const p = { x: center.x + u * ax * c - v * az * s, z: center.z - u * ax * s - v * az * c }
    if (blocked(g, p, .11, true)) return true
    if (!corridor && hits(p, .11, sites.rig, .84, .74)) return true
  }
  return false
}

// Fork tines are thin and only need clearance where they sweep. Pallet pockets,
// the filling frame interior and a warehouse bay channel stay reachable; every
// other wall, door, rack or stored load blocks them at any lift height.
export function forkTipBlocked(g: Game, tip: Point) {
  if (g.pallets.some(v => Math.abs(tip.x - v.x) < .74 && Math.abs(tip.z - v.z) < .69)) return false
  if (Math.abs(tip.x - sites.rig.x) < .62 && Math.abs(tip.z - sites.rig.z) < .85) return false
  if (tip.z > 14.15 && tip.z < 16.25) {
    const i = Math.round((tip.x - slot(0).x) / 1.6)
    if (i >= 0 && i < 20 && Math.abs(tip.x - slot(i).x) < .55) return false
  }
  return blocked(g, tip, .08)
}

// Choose where a dropped sack lands. The point in front of the worker is tried
// first, then a fan of side/back positions, so a fall next to a wall, door,
// pallet or forklift never pushes the sack through an obstacle or out of the hall.
const dropAngles = [0, Math.PI / 4, -Math.PI / 4, Math.PI / 2, -Math.PI / 2, Math.PI * 3 / 4, -Math.PI * 3 / 4, Math.PI]
export function dropPoint(g: Game, w: Point & { yaw: number }) {
  const fx = -Math.sin(w.yaw), fz = -Math.cos(w.yaw)
  for (const d of [.48, .62, .78, .38]) {
    for (const a of dropAngles) {
      const c = Math.cos(a), s = Math.sin(a)
      const dx = fx * c - fz * s, dz = fx * s + fz * c
      const p = { x: w.x + dx * d, z: w.z + dz * d }
      if (!footBlocked(g, p)) return { ...p, dx, dz }
    }
  }
  return { x: w.x, z: w.z, dx: fx, dz: fz }
}

// Nearest standing position for a loose prop that somehow left the playable
// floor. The worker is guaranteed a walkable cell, so a sack placed here is
// always reachable and keeps its ID and source.
export function nearestFree(g: Game, x: number, z: number, radius = 6) {
  x = Math.max(-16.1, Math.min(16.1, x || 0))
  z = Math.max(-9.65, Math.min(16.1, z || 0))
  if (!footBlocked(g, { x, z })) return { x, z }
  for (let r = .15; r <= radius; r += .15) {
    for (let i = 0; i < 16; i++) {
      const a = i * Math.PI / 8
      const p = { x: x + Math.cos(a) * r, z: z + Math.sin(a) * r }
      if (!footBlocked(g, p)) return p
    }
  }
  return { x, z }
}
