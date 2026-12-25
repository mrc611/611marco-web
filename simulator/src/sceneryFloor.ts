import {wearSlabs} from './wear'
import * as T from 'three'
import { sites, slot } from './model'

export function randomSource(seed: number) {
  return () => (seed = Math.imul(seed, 1664525) + 1013904223 >>> 0) / 4294967296
}

export function surface(w: number, h = w) {
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  return canvas.getContext('2d')!
}

// A single, metre-aligned surface for the entire floor. Keeping wear and markings in
// the same atlas avoids transparent decals and depth fighting at grazing angles.
export function concreteFloor(mobile: boolean) {
  const rand = randomSource(157)
  const N = mobile ? 1536 : 2560
  const scale = N / 36
  const ctx = surface(N)
  ctx.scale(scale, scale)
  ctx.translate(18, 18)
  const yellow = '#f8b52e'
  const ivory = '#e9e7d9'
  const rect = (tint: string, x: number, z: number, w: number, d: number) => {
    ctx.fillStyle = tint
    ctx.fillRect(x - w / 2, z - d / 2, w, d)
  }
  const line = (tint: string, width: number, ...p: number[]) => {
    ctx.beginPath()
    ctx.moveTo(p[0], p[1])
    for (let i = 2; i < p.length; i += 2) ctx.lineTo(p[i], p[i + 1])
    ctx.strokeStyle = tint
    ctx.lineWidth = width
    ctx.stroke()
  }
  const label = (x: number, z: number, h: number, text: string, tint: string, flip = false) => {
    ctx.save()
    ctx.translate(x, z)
    ctx.rotate(flip ? Math.PI : 0)
    ctx.scale(h / 125, h / 100)
    ctx.font = '900 100px Arial, sans-serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillStyle = tint
    ctx.fillText(text, 0, 0)
    ctx.restore()
  }
  function warning(x: number, z: number, width: number, depth: number) {
    rect('#353633', x, z, width, depth)
    ctx.save()
    ctx.beginPath()
    ctx.rect(x - width / 2, z - depth / 2, width, depth)
    ctx.clip()
    for (let a = x - width / 2 - depth; a < x + width / 2 + depth; a += 0.42)
      line(yellow, 0.16, a, z - depth, a + 2 * depth, z + depth)
    ctx.restore()
  }
  function shadow(x: number, z: number, w: number, d: number, opacity: number) {
    ctx.save()
    ctx.translate(x, z)
    ctx.scale(w, d)
    const gradient = ctx.createRadialGradient(0, 0, 0, 0, 0, 1)
    gradient.addColorStop(0, 'rgba(12, 17, 22, ' + opacity + ')')
    gradient.addColorStop(1, 'rgba(12, 17, 22, 0)')
    ctx.fillStyle = gradient
    ctx.fillRect(-1, -1, 2, 2)
    ctx.restore()
  }
  for (let x = -18; x < 18; x += 4.5)
    for (let z = -18; z < 18; z += 4.5) {
      const v = Math.floor(111 + rand() * 18)
      rect('rgb(' + v + ',' + (v + 2) + ',' + (v + 2) + ')', x + 2.25, z + 2.25, 4.55, 4.55)
    }
  for (let i = 0; i < 110; i++) shadow(rand() * 36 - 18, rand() * 36 - 18, 0.4 + rand() * 2, 0.2 + rand(), rand() * 0.12)
  // Inspection walkways flank the forklift aisle.
  for (const x of [-14.3, 14.3]) {
    rect('#52656a', x, 0, 1.38, 26)
    for (const side of [-1, 1]) rect(ivory, x + side * 0.69, 0, 0.075, 26)
    for (let z = -12; z < 13; z += 3)
      line(ivory, 0.105, x - 0.29, z + 0.28, x, z, x + 0.29, z + 0.28)
  }
  for (const z of [2.75, 8.1]) rect(yellow, 0, z, 26.1, 0.105)
  for (let x = -12.6; x < 13; x += 2.5) rect(ivory, x, 5.425, 1.1, 0.07)
  for (const side of [-1, 1]) {
    for (let x = -10; x <= 10; x += 10) {
      const z = 5.425 + side * 1.3
      rect(ivory, x, z, 1.44, 0.15)
      line(ivory, 0.16, x + side * 0.28, z - 0.35, x + side * 0.78, z, x + side * 0.28, z + 0.35)
    }
    for (let z = 3; z < 8.1; z += 0.57) rect(ivory, side * 14.3, z, 1.24, 0.29)
  }
  for (const side of [-1, 1]) {
    rect(yellow, sites.truck.x + side * 1.76, -10, 0.14, 15.8)
    rect(yellow, sites.truck.x + side * 1.5, -2.16, 0.55, 0.14)
    rect('#272a2e', sites.truck.x + side * 1.38, -10, 0.045, 13.95)
    shadow(sites.truck.x + side, -10.3, 1.3, 5.0, 0.55)
  }
  warning(sites.truck.x, -5.24, 3.36, 0.3)
  for (const site of [sites.loading, sites.reserve, sites.line, sites.rig]) {
    const { x, z } = site
    line(yellow, 0.11, x - 0.92, z + 1.55, x - 0.92, z - 1.12, x + 0.92, z - 1.12, x + 0.92, z + 1.55)
    for (const s of [-1, 1]) {
      rect(yellow, x + s * 0.76, z + 1.5, 0.34, 0.11)
      for (let i = 0; i < 7; i++) rect(yellow, x + s * 0.92, z + 2.1 + i * 0.88, 0.09, 0.44)
    }
    for (let i = 0; i < 2; i++)
      line(ivory, 0.117, x - 0.44, z + 2.7 + i * 0.52, x, z + 2.36 + i * 0.52, x + 0.44, z + 2.7 + i * 0.52)
  }
  warning(sites.table.x, -4.78, 1.88, 0.22)
  warning(sites.supplies.x, -4.78, 2.55, 0.22)
  for (const site of [sites.table, sites.supplies, sites.service, sites.rig]) shadow(site.x, site.z, 2.2, 1.8, 0.62)
  rect(yellow, 0, 16.53, 32.1, 0.105)
  for (let i = 0; i < 20; i++) {
    const { x, z } = slot(i)
    label(x, z - 1.57, 0.56, String(i + 1).padStart(2, '0'), ivory, true)
    rect(yellow, x, z - 1.08, 1.13, 0.085)
    rect(yellow, x - 0.8, z, 0.082, 2.23)
  }
  rect(yellow, 16, 15.4, 0.082, 2.23)
  // Worn paint, rubber streaks and cuts across multiple slabs.
  for (let i = 0; i < 8600; i++) {
    const x = rand() * 36 - 18, z = rand() * 36 - 18
    ctx.globalAlpha = 0.12 + rand() * 0.49
    line(rand() > 0.4 ? '#858887' : '#484645', 0.007 + rand() * 0.042, x, z, x + rand() * 0.13 - 0.065, z + rand() ** 3 * 0.56)
  }
  for (let i = 0; i < 65; i++) {
    const x = rand() * 26 - 13, z = rand() * 20 - 8, a = rand() * Math.PI, radius = 1 + rand() * 2.6
    for (const s of [0, 0.92]) for (let n = 0; n < 6; n++) {
      ctx.beginPath()
      ctx.arc(x, z, radius + s + n * 0.033, a, a + 0.32 + rand() * 1.06)
      ctx.lineWidth = 0.029
      ctx.globalAlpha = 0.026 + rand() * 0.082
      ctx.strokeStyle = '#282826'
      ctx.stroke()
    }
  }
  ctx.globalAlpha = 1
  for (let i = -13.5; i < 18; i += 4.5) {
    for (const [offset, width, tint] of [[0, 0.07, '#45454022'], [0.019, 0.019, '#c5c8c4'], [0, 0.02, '#484744']] as const) {
      rect(tint, i + offset, 0, width, 36)
      rect(tint, 0, i + offset, 36, width)
    }
  }
  for (let i = -17; i < 18; i += 2) {
    shadow(i, -14, 5.2, 5.9, 0.55)
    for (const s of [-1, 1]) {
      shadow(17.8 * s, i, 2.2, 3.9, 0.61)
      shadow(i, s * 17.8, 3.9, 2.2, 0.61)
    }
  }
  for (const [x, width] of [[-13.55, 6.5], [5.1, 22.7]]) {
    const n = Math.ceil(width / 2.1)
    shadow(x, -10.25, width * 0.73, 0.99, 0.28)
    for (let i = 0; i <= n; i++) shadow(x - width / 2 + width * i / n, -10.25, 0.59, 0.43, 0.8)
  }

  wearSlabs(ctx)
  // Fractal variation in both albedo and roughness breaks up the broad highlights.
  const grain = surface(512)
  const pixels = grain.createImageData(512, 512)
  for (let i = 0; i < pixels.data.length; i += 4) {
    const v = (rand() + rand()) * 125
    pixels.data[i] = pixels.data[i + 1] = pixels.data[i + 2] = v
    pixels.data[i + 3] = 255
  }
  grain.putImageData(pixels, 0, 0)
  ctx.globalCompositeOperation = 'overlay'
  for (const [size, strength] of [[18, 0.25], [64, 0.18], [210, 0.14], [512, 0.16]]) {
    ctx.globalAlpha = strength
    ctx.drawImage(grain.canvas, 0, 0, size, size, -18, -18, 36, 36)
  }
  ctx.globalAlpha = 0.28
  for (let x = -18; x < 18; x += 6)
    for (let z = -18; z < 18; z += 6) ctx.drawImage(grain.canvas, x, z, 6, 6)

  const albedo = new T.CanvasTexture(ctx.canvas)
  albedo.colorSpace = T.SRGBColorSpace
  albedo.anisotropy = 3
  const detail = new T.CanvasTexture(grain.canvas)
  detail.wrapT = detail.wrapS = T.RepeatWrapping
  detail.repeat.set(13, 13)
  detail.anisotropy = 4
  const material = new T.MeshStandardMaterial({
    map: albedo, roughnessMap: detail, roughness: 0.99, metalness: 0.055,
    bumpMap: mobile ? null : detail, bumpScale: 0.0008,
  })
  if (!mobile) {
    // A blurred analytic reflection of the window band on the polished slab.
    // Intersect the reflected view with the four walls instead of re-rendering.
    material.onBeforeCompile = shader => {
      shader.vertexShader = 'varying vec3 slabPos;\n' + shader.vertexShader.replace(
        '#include <begin_vertex>', '#include <begin_vertex>\nslabPos = (modelMatrix * vec4(position, 1.)).xyz;')
      shader.fragmentShader = 'varying vec3 slabPos;\n' + shader.fragmentShader.replace(
        '#include <opaque_fragment>', `
        vec3 ray = normalize(slabPos - cameraPosition);
        vec2 wallDist = (vec2(18.) - sign(ray.xz) * slabPos.xz) / max(abs(ray.xz), vec2(.00001));
        float hitDist = min(wallDist.x, wallDist.y);
        vec3 hit = slabPos + ray * hitDist;
        float band = max(0., 1. - abs(7.55 + hit.y + 1.7*(roughnessFactor-.5)) / 3.);
        float windowX = (wallDist.x < wallDist.y ? hit.z : hit.x);
        float mullion = .6 + .4 * smoothstep(0., .19, abs(fract(windowX/6.) - .5));
        outgoingLight += vec3(.82,.91,1.) * band * band * mullion * .56 * (1.-roughnessFactor);
        #include <opaque_fragment>`)
    }
  }
  const mesh = new T.Mesh(new T.PlaneGeometry(36, 36), material)
  mesh.rotation.x = -Math.PI / 2
  mesh.receiveShadow = true
  return mesh
}
