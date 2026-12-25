// Lightweight 2D map preview of the real Zarechny data. Used when WebGL 2 is
// not available (for example in a browser with GPU rendering disabled) so the
// city data is still visible and interactive: drag to pan, wheel to zoom.
import type {CityData} from './city3d'

const AREA_COLORS: Record<string, string> = {
  farmland: '#939a68', grass: '#7e9762', residential: '#8d9780', industrial: '#8f918e',
  park: '#6f9857', cemetery: '#788b6b', wood: '#466a46', water: '#5c88a5', parking: '#888884',
}
const AREA_ORDER = ['farmland', 'cemetery', 'residential', 'industrial', 'grass', 'park', 'wood', 'water', 'parking']
const ROAD_COLORS: Record<string, string> = {
  asphalt: '#4b5053', service: '#5c6061', track: '#8a7a5f', sidewalk: '#c9c6bb', path: '#b3a486',
}

export async function preview2d(canvas: HTMLCanvasElement) {
  const loading = document.getElementById('loading')
  const response = await fetch('/city/zarechny.json')
  const data = await response.json() as CityData
  const ctx = canvas.getContext('2d')!
  const {minX, maxX, minZ, maxZ} = data.meta.bounds
  let W = 0, H = 0, dpr = 1
  let scale = 0.1, cx = (minX + maxX) / 2, cz = (minZ + maxZ) / 2

  function resize(fit = false) {
    dpr = Math.min(devicePixelRatio || 1, 2)
    W = innerWidth; H = innerHeight
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr)
    canvas.style.width = W + 'px'; canvas.style.height = H + 'px'
    if (fit) {
      scale = Math.min(W / (maxX - minX), H / (maxZ - minZ)) * 0.96
      cx = (minX + maxX) / 2; cz = (minZ + maxZ) / 2
    }
    draw()
  }
  function toWorld(sx: number, sy: number) {
    return [cx + (sx - W / 2) / scale, cz + (sy - H / 2) / scale]
  }
  function draw() {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    ctx.fillStyle = '#6f875c'
    ctx.fillRect(0, 0, W, H)
    ctx.save()
    ctx.translate(W / 2, H / 2)
    ctx.scale(scale, scale)
    ctx.translate(-cx, -cz)
    // Landuse polygons, same priority as the 3D ground texture.
    for (const kind of AREA_ORDER) {
      ctx.fillStyle = AREA_COLORS[kind]
      for (const a of data.areas) {
        if (a.k !== kind || a.p.length < 3) continue
        ctx.beginPath()
        a.p.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]))
        ctx.closePath(); ctx.fill()
      }
    }
    // Roads and sidewalks with their real widths in metres.
    ctx.lineCap = 'round'; ctx.lineJoin = 'round'
    for (const order of ['track', 'service', 'asphalt', 'path', 'sidewalk']) {
      for (const r of data.roads) {
        if (r.k !== order || r.p.length < 2) continue
        ctx.strokeStyle = ROAD_COLORS[order]
        ctx.lineWidth = Math.max(r.w, 1.4 / scale)
        ctx.beginPath()
        r.p.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]))
        ctx.stroke()
      }
    }
    // Buildings.
    ctx.lineWidth = 0.7 / scale
    for (const b of data.buildings) {
      if (b.p.length < 3) continue
      ctx.beginPath()
      b.p.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]))
      ctx.closePath()
      ctx.fillStyle = '#' + b.wc.toString(16).padStart(6, '0')
      ctx.fill()
      ctx.strokeStyle = 'rgba(28,32,34,.28)'
      ctx.stroke()
    }
    // Hangar site and its open east gate.
    ctx.fillStyle = '#233d52'
    ctx.fillRect(-18, -18, 36, 36)
    ctx.lineWidth = 1.2 / scale
    ctx.strokeStyle = '#ffb024'
    ctx.strokeRect(-18, -18, 36, 36)
    ctx.strokeStyle = '#ffcc37'
    ctx.lineWidth = 4 / scale
    ctx.beginPath(); ctx.moveTo(18, 5.2); ctx.lineTo(18, 9.7); ctx.stroke()
    ctx.restore()
    // Labels and attribution (screen space).
    const pad = 14
    ctx.font = '600 15px Inter, system-ui, sans-serif'
    ctx.fillStyle = 'rgba(12,18,22,.82)'
    const lines = [
      'Заречный, Свердловская область · 1:1 · 2D-превью (WebGL недоступен)',
      `Домов: ${data.meta.stats.buildings} · дорог: ${data.meta.stats.roads} · тротуаров и троп: ${data.meta.stats.sidewalks_and_paths}`,
      '© OpenStreetMap contributors (ODbL) · рельеф: AWS Terrain Tiles',
    ]
    const tw = Math.min(W - pad * 2, 620)
    ctx.fillRect(pad, H - pad - 78, tw, 78)
    ctx.fillStyle = '#eef3f4'
    ctx.fillText(lines[0], pad + 12, H - pad - 50)
    ctx.font = '400 13px Inter, system-ui, sans-serif'
    ctx.fillStyle = '#c7d2d7'
    ctx.fillText(lines[1], pad + 12, H - pad - 28)
    ctx.fillText(lines[2], pad + 12, H - pad - 9)
    ctx.font = '400 12px Inter, system-ui, sans-serif'
    ctx.fillStyle = 'rgba(20,28,32,.7)'
    ctx.fillText('Колесо — масштаб · перетаскивание — сдвиг', pad + 12, pad + 20)
  }

  let drag: {x: number; y: number} | null = null
  canvas.addEventListener('pointerdown', e => {
    drag = {x: e.clientX, y: e.clientY}; canvas.setPointerCapture(e.pointerId)
  })
  canvas.addEventListener('pointermove', e => {
    if (!drag) return
    cx -= (e.clientX - drag.x) / scale; cz -= (e.clientY - drag.y) / scale
    drag = {x: e.clientX, y: e.clientY}; draw()
  })
  const stop = () => { drag = null }
  canvas.addEventListener('pointerup', stop); canvas.addEventListener('pointercancel', stop)
  canvas.addEventListener('wheel', e => {
    e.preventDefault()
    const [wx, wz] = toWorld(e.clientX, e.clientY)
    scale = Math.max(0.04, Math.min(8, scale * (e.deltaY < 0 ? 1.16 : 1 / 1.16)))
    const [nx, nz] = toWorld(e.clientX, e.clientY)
    cx += wx - nx; cz += wz - nz
    draw()
  }, {passive: false})
  addEventListener('resize', () => resize(false))
  resize(true)
  if (loading) loading.hidden = true
  ;(window as unknown as {__city2d?: unknown}).__city2d = data.meta
}
