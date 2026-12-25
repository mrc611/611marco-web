import * as T from 'three'

// Real city of Zarechny (Sverdlovsk oblast) built from open data:
// OpenStreetMap footprints / roads / landuse (ODbL, © OpenStreetMap contributors)
// and AWS Terrain Tiles elevation. One local metre = one world unit (1:1).

export interface CityMeta {
  title: string
  site: {lat: number; lon: number; x: number; z: number; elevation_m: number}
  bounds: {minX: number; maxX: number; minZ: number; maxZ: number}
  terrain: {x0: number; z0: number; step: number; nx: number; nz: number; bin: string}
  gate: {side: string; x: number; z: number; width: number}
  access?: {d: number; x: number; z: number; w: number; n: string}
  attribution: string
  stats: Record<string, number>
  [key: string]: unknown
}
export interface CityBuilding {p: number[][]; h: number; wc: number; rc: number; est?: number; n?: string}
export interface CityRoad {p: number[][]; w: number; k: string; n?: string; drive?: number; sf?: string}
export interface CityArea {k: string; p: number[][]; b?: number[]}
export interface CityData {meta: CityMeta; buildings: CityBuilding[]; roads: CityRoad[]; areas: CityArea[]; pois: {k: string; n: string; x: number; z: number}[]}
export interface CityWorld {data: CityData; heights: Int16Array}

let grid: {x0: number; z0: number; step: number; nx: number; nz: number; data: Int16Array} | null = null

// Bilinear real terrain elevation relative to the hangar slab (metres).
export function terrainHeight(x: number, z: number) {
  if (!grid) return 0
  const fx = (x - grid.x0) / grid.step, fz = (z - grid.z0) / grid.step
  const i = Math.max(0, Math.min(grid.nx - 2, Math.floor(fx)))
  const j = Math.max(0, Math.min(grid.nz - 2, Math.floor(fz)))
  const tx = Math.max(0, Math.min(1, fx - i)), tz = Math.max(0, Math.min(1, fz - j))
  const d = grid.data, n = grid.nx
  const a = d[j * n + i] / 10, b = d[j * n + i + 1] / 10
  const c = d[(j + 1) * n + i] / 10, e = d[(j + 1) * n + i + 1] / 10
  return (a * (1 - tx) + b * tx) * (1 - tz) + (c * (1 - tx) + e * tx) * tz
}

// Height of the walkable surface: the hangar slab is at y = 0, outside the
// terrain follows the real DEM (the pad around the slab is graded to meet it).
export function walkHeight(x: number, z: number) {
  if (Math.abs(x) <= 18.05 && Math.abs(z) <= 18.05) return 0
  return terrainHeight(x, z)
}

export async function loadCityWorld(): Promise<CityWorld> {
  const [jr, hr] = await Promise.all([
    fetch('/city/zarechny.json'),
    fetch('/city/terrain.bin'),
  ])
  if (!jr.ok || !hr.ok) throw new Error('city data HTTP ' + jr.status + '/' + hr.status)
  const data = await jr.json() as CityData
  const buf = await hr.arrayBuffer()
  const heights = new Int16Array(buf)
  const t = data.meta.terrain
  if (heights.length !== t.nx * t.nz) throw new Error('terrain grid size mismatch')
  grid = {x0: t.x0, z0: t.z0, step: t.step, nx: t.nx, nz: t.nz, data: heights}
  return {data, heights}
}

export function cityHash(s: string | number) {
  let h = 2166136261
  const str = String(s)
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619) }
  return h >>> 0
}

function facadesTexture() {
  const c = document.createElement('canvas')
  c.width = c.height = 64
  const x = c.getContext('2d')!
  x.fillStyle = '#d9d7d0'
  x.fillRect(0, 0, 64, 64)
  // Panel seams.
  x.fillStyle = 'rgba(60,64,68,.20)'
  x.fillRect(0, 0, 64, 2)
  x.fillRect(0, 61, 64, 3)
  // Window with a frame.
  x.fillStyle = '#efeee8'
  x.fillRect(15, 16, 34, 34)
  const g = x.createLinearGradient(0, 18, 0, 48)
  g.addColorStop(0, '#8da2ae')
  g.addColorStop(0.45, '#5e7380')
  g.addColorStop(1, '#3d4f5a')
  x.fillStyle = g
  x.fillRect(18, 19, 28, 28)
  x.fillStyle = 'rgba(235,242,246,.55)'
  x.fillRect(18, 19, 28, 5)
  x.fillStyle = '#e8e7e0'
  x.fillRect(30, 19, 2, 28)
  x.fillRect(18, 32, 28, 2)
  x.fillStyle = 'rgba(25,28,30,.35)'
  x.fillRect(14, 50, 36, 2)
  const t = new T.CanvasTexture(c)
  t.wrapS = t.wrapT = T.RepeatWrapping
  t.colorSpace = T.SRGBColorSpace
  t.anisotropy = 4
  return t
}

function landuseTexture(data: CityData) {
  const {minX, maxX, minZ, maxZ} = data.meta.bounds
  const W = 2048, H = 2048
  const c = document.createElement('canvas')
  c.width = W; c.height = H
  const x = c.getContext('2d')!
  const sx = W / (maxX - minX), sz = H / (maxZ - minZ)
  const X = (v: number) => (v - minX) * sx
  const Z = (v: number) => (v - minZ) * sz
  x.fillStyle = '#6f875c'
  x.fillRect(0, 0, W, H)
  const colors: Record<string, string> = {
    farmland: '#939a68', grass: '#7e9762', residential: '#8d9780', industrial: '#8f918e',
    park: '#6f9857', cemetery: '#788b6b', wood: '#466a46', water: '#5c88a5', parking: '#888884',
  }
  const order = ['farmland', 'cemetery', 'residential', 'industrial', 'grass', 'park', 'wood', 'water', 'parking']
  for (const kind of order) {
    x.fillStyle = colors[kind] || '#7a8c64'
    for (const a of data.areas) {
      if (a.k !== kind || a.p.length < 3) continue
      x.beginPath()
      a.p.forEach((p, i) => i ? x.lineTo(X(p[0]), Z(p[1])) : x.moveTo(X(p[0]), Z(p[1])))
      x.closePath()
      x.fill()
      if (kind === 'water') {
        x.strokeStyle = 'rgba(180,210,225,.55)'
        x.lineWidth = 1.4
        x.stroke()
      }
    }
  }
  // Subtle ground grain so the big terrain does not look like flat paint.
  let seed = 12345
  const rnd = () => (seed = Math.imul(seed, 1664525) + 1013904223 >>> 0) / 4294967296
  x.globalAlpha = 0.07
  for (let i = 0; i < 7000; i++) {
    const w = 2 + rnd() * 26, h = 2 + rnd() * 18
    x.fillStyle = rnd() < 0.5 ? '#26351f' : '#d6d6b8'
    x.fillRect(rnd() * W, rnd() * H, w, h)
  }
  x.globalAlpha = 1
  const t = new T.CanvasTexture(c)
  t.flipY = false
  t.colorSpace = T.SRGBColorSpace
  t.anisotropy = 4
  t.wrapS = t.wrapT = T.ClampToEdgeWrapping
  return t
}

export function buildCity(scene: T.Scene, world: CityWorld) {
  const data = world.data
  const group = new T.Group()
  group.name = 'city-zarechny'
  scene.add(group)
  const tmeta = data.meta.terrain
  const {x0, z0, step, nx, nz} = tmeta
  const H = world.heights
  const minX = x0, maxX = x0 + (nx - 1) * step, minZ = z0, maxZ = z0 + (nz - 1) * step
  const texW = maxX - minX, texH = maxZ - minZ

  // ── terrain: chunked mesh, UV maps the painted OSM landuse ──
  const landuse = landuseTexture(data)
  const terrainMat = new T.MeshStandardMaterial({map: landuse, roughness: 0.98, metalness: 0})
  // Level of detail by distance from the hangar: 16 m grid near the player,
  // 32 m in the middle distance and 64 m at the edge of the town. Heights and
  // slopes stay real; this only removes invisible terrain triangles far away.
  const BLOCK = 64
  for (let cj = 0; cj < nz - 1; cj += BLOCK) {
    for (let ci = 0; ci < nx - 1; ci += BLOCK) {
      const w = Math.min(BLOCK, nx - 1 - ci), d = Math.min(BLOCK, nz - 1 - cj)
      const midX = x0 + (ci + w / 2) * step, midZ = z0 + (cj + d / 2) * step
      const dist = Math.hypot(midX, midZ)
      const stride = dist < 700 ? 1 : dist < 1800 ? 2 : 4
      const xs: number[] = [], zs: number[] = []
      for (let g = ci; g < ci + w; g += stride) xs.push(g)
      xs.push(ci + w)
      for (let g = cj; g < cj + d; g += stride) zs.push(g)
      zs.push(cj + d)
      const cols = xs.length, rows = zs.length
      const pos = new Float32Array(cols * rows * 3)
      const uv = new Float32Array(cols * rows * 2)
      const idx: number[] = []
      for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
        const gi = xs[i], gj = zs[j]
        const v = (j * cols + i)
        pos[v * 3] = x0 + gi * step
        pos[v * 3 + 1] = H[gj * nx + gi] / 10
        pos[v * 3 + 2] = z0 + gj * step
        uv[v * 2] = (pos[v * 3] - minX) / texW
        uv[v * 2 + 1] = (pos[v * 3 + 2] - minZ) / texH
      }
      for (let j = 0; j < rows - 1; j++) for (let i = 0; i < cols - 1; i++) {
        const a = j * cols + i, b = a + 1, c = a + cols, e = c + 1
        idx.push(a, c, b, b, c, e)
      }
      const g = new T.BufferGeometry()
      g.setAttribute('position', new T.BufferAttribute(pos, 3))
      g.setAttribute('uv', new T.BufferAttribute(uv, 2))
      g.setIndex(idx)
      g.computeVertexNormals()
      const mesh = new T.Mesh(g, terrainMat)
      mesh.name = 'city-terrain'
      mesh.receiveShadow = true
      mesh.matrixAutoUpdate = false
      group.add(mesh)
    }
  }

  // ── buildings: extruded OSM footprints, merged into two draw calls ──
  const wp: number[] = [], wuv: number[] = [], wcol: number[] = []
  const roofPos: number[] = [], roofCol: number[] = []
  const pushWall = (x: number, y: number, z: number, u: number, v: number, c: T.Color) => {
    wp.push(x, y, z); wuv.push(u, v); wcol.push(c.r, c.g, c.b)
  }
  for (const b of data.buildings) {
    const ring = b.p
    if (ring.length < 3) continue
    let cx = 0, cz = 0, minG = Infinity
    for (const p of ring) {
      cx += p[0]; cz += p[1]
      const gh = terrainHeight(p[0], p[1])
      if (gh < minG) minG = gh
    }
    cx /= ring.length; cz /= ring.length
    const base = terrainHeight(cx, cz)
    const bottom = Math.min(base - 1.5, minG - 1.5)
    const top = base + b.h
    const wallC = new T.Color(b.wc)
    const roofC = new T.Color(b.rc)
    for (let i = 0; i < ring.length; i++) {
      const a = ring[i], q = ring[(i + 1) % ring.length]
      const dx = q[0] - a[0], dz = q[1] - a[1]
      const len = Math.hypot(dx, dz)
      if (len < 0.08) continue
      const u1 = len / 3.2
      const vb = bottom / 3.0, vt = top / 3.0
      pushWall(a[0], bottom, a[1], 0, vb, wallC)
      pushWall(q[0], bottom, q[1], u1, vb, wallC)
      pushWall(q[0], top, q[1], u1, vt, wallC)
      pushWall(a[0], bottom, a[1], 0, vb, wallC)
      pushWall(q[0], top, q[1], u1, vt, wallC)
      pushWall(a[0], top, a[1], 0, vt, wallC)
    }
    // Roof triangulation (flat roof at OSM height).
    const contour = ring.map(p => new T.Vector2(p[0], p[1]))
    let faces: number[][] = []
    try { faces = T.ShapeUtils.triangulateShape(contour, []) as number[][] } catch { faces = [] }
    if (!faces.length && ring.length >= 3) {
      for (let i = 1; i < ring.length - 1; i++) faces.push([0, i, i + 1])
    }
    for (const f of faces) {
      let [i, j, k] = f
      const ax = ring[i][0], az = ring[i][1], bx = ring[j][0], bz = ring[j][1], cx2 = ring[k][0], cz2 = ring[k][1]
      const ny = (bz - az) * (cx2 - ax) - (bx - ax) * (cz2 - az)
      if (ny < 0) { const t = j; j = k; k = t }
      const A = ring[i], B = ring[j], C = ring[k]
      const y = top + 0.02
      roofPos.push(A[0], y, A[1], B[0], y, B[1], C[0], y, C[1])
      roofCol.push(roofC.r, roofC.g, roofC.b, roofC.r, roofC.g, roofC.b, roofC.r, roofC.g, roofC.b)
    }
  }
  if (wp.length) {
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(wp, 3))
    g.setAttribute('uv', new T.Float32BufferAttribute(wuv, 2))
    g.setAttribute('color', new T.Float32BufferAttribute(wcol, 3))
    g.computeVertexNormals()
    const mat = new T.MeshStandardMaterial({
      map: facadesTexture(), vertexColors: true, roughness: 0.86, metalness: 0.02, side: T.DoubleSide,
    })
    const mesh = new T.Mesh(g, mat)
    mesh.name = 'city-building-walls'
    mesh.castShadow = false; mesh.receiveShadow = false
    group.add(mesh)
  }
  if (roofPos.length) {
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(roofPos, 3))
    g.setAttribute('color', new T.Float32BufferAttribute(roofCol, 3))
    g.computeVertexNormals()
    const mat = new T.MeshStandardMaterial({vertexColors: true, roughness: 0.93, metalness: 0, side: T.DoubleSide})
    const mesh = new T.Mesh(g, mat)
    mesh.name = 'city-building-roofs'
    group.add(mesh)
  }

  // ── roads and sidewalks: ribbons with real OSM widths, draped on terrain ──
  const GROUP_COLOR: Record<string, number> = {
    asphalt: 0x4b5053, service: 0x5c6061, track: 0x8a7a5f,
    sidewalk: 0xa9a8a0, path: 0x9a8d72,
  }
  const GROUP_OFFSET: Record<string, number> = {
    asphalt: 0.16, service: 0.15, track: 0.12, sidewalk: 0.20, path: 0.16,
  }
  const rpos: number[] = [], rcol: number[] = []
  function ribbon(pts: number[][], width: number, kind: string) {
    if (pts.length < 2 || width <= 0) return
    const half = width / 2
    const left: number[][] = [], right: number[][] = []
    for (let i = 0; i < pts.length; i++) {
      const p = pts[i]
      let n1x = 0, n1z = 0, n2x = 0, n2z = 0, hasPrev = false, hasNext = false
      if (i > 0) {
        const a = pts[i - 1]
        const dx = p[0] - a[0], dz = p[1] - a[1], L = Math.hypot(dx, dz) || 1
        n1x = dz / L; n1z = -dx / L; hasPrev = true
      }
      if (i < pts.length - 1) {
        const b = pts[i + 1]
        const dx = b[0] - p[0], dz = b[1] - p[1], L = Math.hypot(dx, dz) || 1
        n2x = dz / L; n2z = -dx / L; hasNext = true
      }
      let nx = (hasPrev ? n1x : 0) + (hasNext ? n2x : 0)
      let nz = (hasPrev ? n1z : 0) + (hasNext ? n2z : 0)
      let L = Math.hypot(nx, nz)
      if (L < 1e-6) { nx = n2x; nz = n2z; L = 1 }
      nx /= L; nz /= L
      let scale = 1
      if (hasPrev && hasNext) {
        const dot = nx * n1x + nz * n1z
        if (dot > 0.2) scale = Math.min(2.6, 1 / dot)
      }
      const ox = nx * half * scale, oz = nz * half * scale
      left.push([p[0] + ox, p[1] + oz])
      right.push([p[0] - ox, p[1] - oz])
    }
    const baseColor = new T.Color(GROUP_COLOR[kind] ?? GROUP_COLOR.asphalt)
    const off = GROUP_OFFSET[kind] ?? 0.15
    const shade = 0.9 + 0.2 * ((cityHash(pts[0][0] * 131 + pts[0][1] * 977) % 1000) / 1000)
    const vary = (c: T.Color) => [c.r * shade, c.g * shade, c.b * shade] as const
    const pushVert = (x: number, z: number) => {
      const y = terrainHeight(x, z) + off
      rpos.push(x, y, z)
      const col = vary(baseColor); rcol.push(col[0], col[1], col[2])
    }
    for (let i = 0; i < pts.length - 1; i++) {
      const len = Math.hypot(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1])
      const steps = Math.max(1, Math.ceil(len / 8))
      for (let s = 0; s < steps; s++) {
        const t0 = s / steps, t1 = (s + 1) / steps
        const l0 = [left[i][0] + (left[i + 1][0] - left[i][0]) * t0, left[i][1] + (left[i + 1][1] - left[i][1]) * t0]
        const l1 = [left[i][0] + (left[i + 1][0] - left[i][0]) * t1, left[i][1] + (left[i + 1][1] - left[i][1]) * t1]
        const r0 = [right[i][0] + (right[i + 1][0] - right[i][0]) * t0, right[i][1] + (right[i + 1][1] - right[i][1]) * t0]
        const r1 = [right[i][0] + (right[i + 1][0] - right[i][0]) * t1, right[i][1] + (right[i + 1][1] - right[i][1]) * t1]
        pushVert(l0[0], l0[1]); pushVert(r0[0], r0[1]); pushVert(r1[0], r1[1])
        pushVert(l0[0], l0[1]); pushVert(r1[0], r1[1]); pushVert(l1[0], l1[1])
      }
    }
  }
  for (const r of data.roads) {
    const kind = r.drive ? 'service' : r.k
    ribbon(r.p, r.w, kind)
    // Dashed centre line on wider paved roads.
    if (r.k === 'asphalt' && r.w >= 6.5 && !r.drive) {
      const white = new T.Color(0xd9d9d0)
      const off = 0.19
      for (let i = 0; i < r.p.length - 1; i++) {
        const a = r.p[i], b = r.p[i + 1]
        const dx = b[0] - a[0], dz = b[1] - a[1], len = Math.hypot(dx, dz)
        if (len < 1) continue
        const ux = dx / len, uz = dz / len
        const nx = uz, nz = -ux
        for (let d = 1; d < len; d += 7) {
          const e = Math.min(len, d + 3.2)
          const x1 = a[0] + ux * d, z1 = a[1] + uz * d
          const x2 = a[0] + ux * e, z2 = a[1] + uz * e
          const y1 = terrainHeight(x1, z1) + off, y2 = terrainHeight(x2, z2) + off
          const hw = 0.075
          const push = (x: number, y: number, z: number) => { rpos.push(x, y, z); rcol.push(white.r, white.g, white.b) }
          push(x1 + nx * hw, y1, z1 + nz * hw); push(x1 - nx * hw, y1, z1 - nz * hw); push(x2 - nx * hw, y2, z2 - nz * hw)
          push(x1 + nx * hw, y1, z1 + nz * hw); push(x2 - nx * hw, y2, z2 - nz * hw); push(x2 + nx * hw, y2, z2 + nz * hw)
        }
      }
    }
  }
  if (rpos.length) {
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(rpos, 3))
    g.setAttribute('color', new T.Float32BufferAttribute(rcol, 3))
    g.computeVertexNormals()
    const mat = new T.MeshStandardMaterial({
      vertexColors: true, roughness: 0.95, metalness: 0,
      side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
    })
    const mesh = new T.Mesh(g, mat)
    mesh.name = 'city-roads'
    mesh.receiveShadow = true
    group.add(mesh)
  }
  return group
}
