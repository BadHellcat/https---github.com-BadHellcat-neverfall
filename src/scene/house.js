import * as THREE from 'three'
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js'
import { Sketch } from './sketch.js'
import { AXLE, HITCH_X, ROAD_Y, ROAD_Z, caravanEnd, toWorld, towRoad } from './voyage.js'

const X0 = -9.6
const X1 = 6.6
const Z0 = -4.0
const Z1 = 3.6
const WH = 2.7
const PH = 1.25
const T = 0.16

const CX = -6.1
const CZ = 0.3

const TV = { x: -0.65, y: 1.45, w: 1.34, h: 0.754, z: Z0 + 0.054 }
const YARD = { x0: -14.5, x1: 11.5, z0: -8.5, z1: 10.2, top: -0.3 }

function placer(cx, cz, yaw) {
  const c = Math.cos(yaw)
  const s = Math.sin(yaw)
  return (lx, lz) => [cx + lx * c + lz * s, cz - lx * s + lz * c]
}

function blob(s, x, y, z, r, material = 'plant') {
  const m = new THREE.Matrix4().compose(
    new THREE.Vector3(x, y, z),
    new THREE.Quaternion().setFromEuler(new THREE.Euler(x * 3.1, z * 2.3, 0)),
    new THREE.Vector3(1, 0.85, 1),
  )
  s.solid(new THREE.IcosahedronGeometry(r, 0), m, material)
}

function shadowTexture() {
  const c = document.createElement('canvas')
  c.width = 256
  c.height = 256
  const g = c.getContext('2d')
  const grd = g.createRadialGradient(128, 128, 20, 128, 128, 128)
  grd.addColorStop(0, 'rgba(33, 44, 92, 0.28)')
  grd.addColorStop(0.55, 'rgba(33, 44, 92, 0.12)')
  grd.addColorStop(1, 'rgba(33, 44, 92, 0)')
  g.fillStyle = grd
  g.fillRect(0, 0, 256, 256)
  const tex = new THREE.CanvasTexture(c)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

function puff(s, x, y, z, r, mat) {
  const m = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion(), new THREE.Vector3(1, 0.88, 1))
  s.solid(new THREE.SphereGeometry(r, r < 0.15 ? 10 : 18, r < 0.15 ? 8 : 12), m, mat, false)
}

function rng(seed) {
  let a = Math.floor(seed * 9973) >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const UP = new THREE.Vector3(0, 1, 0)

function limb(s, a, b, r0, r1, mat = 'trunk') {
  const va = new THREE.Vector3(...a)
  const vb = new THREE.Vector3(...b)
  const dir = vb.clone().sub(va)
  const len = dir.length()
  const q = new THREE.Quaternion().setFromUnitVectors(UP, dir.normalize())
  const m = new THREE.Matrix4().compose(va.add(vb).multiplyScalar(0.5), q, new THREE.Vector3(1, 1, 1))
  s.solid(new THREE.CylinderGeometry(r1, r0, len, 7), m, mat, false)
}

function clump(s, x, y, z, r, mat, rand, squash = 0.85) {
  const base = new THREE.IcosahedronGeometry(r, 1)
  base.deleteAttribute('normal')
  base.deleteAttribute('uv')
  const geo = mergeVertices(base)
  base.dispose()
  const pos = geo.attributes.position
  for (let i = 0; i < pos.count; i += 1) {
    const k = 0.86 + hash2(pos.getX(i) * 7.1 + x, pos.getZ(i) * 5.3 + pos.getY(i) * 3.7 + z) * 0.24
    pos.setXYZ(i, pos.getX(i) * k, pos.getY(i) * k, pos.getZ(i) * k)
  }
  geo.computeVertexNormals()
  const m = new THREE.Matrix4().compose(
    new THREE.Vector3(x, y, z),
    new THREE.Quaternion().setFromEuler(new THREE.Euler(rand() * 0.6, rand() * 6.3, rand() * 0.6)),
    new THREE.Vector3(1, squash + rand() * 0.15, 1),
  )
  s.solid(geo, m, mat, false)
}

function crown(s, cx, cy, cz, rx, ry, n, greens, rand, size = 0.42) {
  const spots = []
  for (let i = 0; i < n; i += 1) {
    const th = rand() * Math.PI * 2
    const ph = Math.acos(rand() * 2 - 1)
    const k = Math.cbrt(rand()) * 0.78
    const dy = Math.max(-0.3, Math.cos(ph) * k)
    const x = cx + Math.sin(ph) * Math.cos(th) * k * rx
    const y = cy + dy * ry
    const z = cz + Math.sin(ph) * Math.sin(th) * k * rx
    const mat = dy < -0.12 ? greens[1] : dy > 0.25 ? greens[2] : greens[0]
    clump(s, x, y, z, Math.min(rx, ry) * (size + rand() * 0.18), mat, rand)
    spots.push([x, y, z])
  }
  return spots
}

function leafyTree(h, r, seed, { greens = ['leaf', 'leafDeep', 'leafLight'], fruit = null, trunk = 'trunk', n = 18 } = {}) {
  const s = new Sketch()
  const rand = rng(seed)
  const fork = h * 0.55
  const lean = [(rand() - 0.5) * 0.16, fork, (rand() - 0.5) * 0.16]
  limb(s, [0, -0.02, 0], lean, 0.12, 0.075, trunk)
  const cy = fork + r * 0.55
  const limbs = 3 + Math.floor(rand() * 2)
  for (let i = 0; i < limbs; i += 1) {
    const a = (i / limbs) * Math.PI * 2 + rand()
    const out = r * (0.45 + rand() * 0.25)
    limb(s, [lean[0] * 0.8, fork - 0.15 - rand() * 0.2, lean[2] * 0.8], [Math.cos(a) * out, cy + (rand() - 0.3) * r * 0.4, Math.sin(a) * out], 0.055, 0.025, trunk)
  }
  limb(s, lean, [lean[0], cy + r * 0.3, lean[2]], 0.06, 0.03, trunk)
  crown(s, 0, cy, 0, r, r * 0.72, n, greens, rand)
  if (fruit) {
    for (let i = 0; i < 12; i += 1) {
      const a = rand() * Math.PI * 2
      const e = rand() * 0.9 - 0.15
      const d = r * 1.08
      puff(s, Math.cos(a) * Math.cos(e) * d, cy + Math.sin(e) * r * 0.78, Math.sin(a) * Math.cos(e) * d, 0.055, fruit)
    }
  }
  s.ringY(0, 0.006, 0, r * 0.95, 20, true)
  return s
}

function birchTree(h, r, seed) {
  const s = new Sketch()
  const rand = rng(seed)
  const tops = []
  for (const side of [-1, 1]) {
    const top = [side * r * 0.3 + (rand() - 0.5) * 0.1, h * 0.86, (rand() - 0.5) * 0.2]
    const mid = [side * 0.06, h * 0.32, 0]
    limb(s, [0, -0.02, 0], mid, 0.075, 0.06, 'paper')
    limb(s, mid, top, 0.055, 0.025, 'paper')
    for (let i = 0; i < 5; i += 1) {
      const t = 0.15 + i * 0.17
      const p = [mid[0] + (top[0] - mid[0]) * t, mid[1] + (top[1] - mid[1]) * t, mid[2] + (top[2] - mid[2]) * t]
      const a = rand() * Math.PI * 2
      s.box(0.05, 0.012, 0.02, p[0] + Math.cos(a) * 0.045, p[1], p[2] + Math.sin(a) * 0.045, 'dark', { yaw: -a + Math.PI / 2, lines: false })
    }
    tops.push(top)
  }
  for (const [x, , z] of tops) crown(s, x * 0.8, h * 0.68, z, r * 0.62, h * 0.26, 9, ['leafLight', 'leaf', 'plant'], rand, 0.36)
  s.ringY(0, 0.006, 0, r * 0.8, 18, true)
  return s
}

function poplarTree(h, r, seed) {
  const s = new Sketch()
  const rand = rng(seed)
  limb(s, [0, -0.02, 0], [0, h * 0.5, 0], 0.08, 0.05)
  const n = 14
  for (let i = 0; i < n; i += 1) {
    const t = i / (n - 1)
    const y = h * (0.22 + t * 0.7)
    const w = r * Math.sin(Math.PI * (0.12 + t * 0.84)) ** 0.7
    const a = rand() * Math.PI * 2
    const mat = t < 0.3 ? 'leafDark' : t > 0.7 ? 'leaf' : 'leafDeep'
    clump(s, Math.cos(a) * w * 0.35, y, Math.sin(a) * w * 0.35, w * (0.75 + rand() * 0.2), mat, rand, 1.1)
  }
  s.ringY(0, 0.006, 0, r * 1.1, 16, true)
  return s
}

function skirt(s, x, y, z, rr, hh, mat, rand) {
  const geo = new THREE.CylinderGeometry(0, rr, hh, 14, 1)
  const pos = geo.attributes.position
  const bumps = Array.from({ length: 7 }, () => rand())
  for (let i = 0; i < pos.count; i += 1) {
    if (pos.getY(i) > -hh / 2 + 1e-4) continue
    const a = Math.atan2(pos.getZ(i), pos.getX(i))
    const b = bumps[Math.floor(((a + Math.PI) / (Math.PI * 2)) * 7) % 7]
    const k = 0.82 + b * 0.3
    pos.setXYZ(i, pos.getX(i) * k, -hh / 2 - b * hh * 0.25, pos.getZ(i) * k)
  }
  geo.computeVertexNormals()
  const m = new THREE.Matrix4().compose(
    new THREE.Vector3(x, y, z),
    new THREE.Quaternion().setFromEuler(new THREE.Euler((rand() - 0.5) * 0.12, rand() * 6.3, (rand() - 0.5) * 0.12)),
    new THREE.Vector3(1, 1, 1),
  )
  s.solid(geo, m, mat, false)
}

function spruceTree(h, r, seed) {
  const s = new Sketch()
  const rand = rng(seed)
  limb(s, [0, -0.02, 0], [0, h * 0.9, 0], 0.08, 0.02)
  const tiers = 8
  for (let i = 0; i < tiers; i += 1) {
    const t = i / (tiers - 1)
    const rr = r * (1 - t * 0.86) * (0.92 + rand() * 0.16)
    const hh = h * (0.24 - t * 0.08)
    skirt(s, (rand() - 0.5) * 0.04, h * (0.16 + t * 0.7) + hh / 2, (rand() - 0.5) * 0.04, rr, hh, i % 2 ? 'needle' : 'needleDark', rand)
  }
  s.ringY(0, 0.006, 0, r * 0.95, 18, true)
  return s
}

function pineTree(h, r, seed) {
  const s = new Sketch()
  const rand = rng(seed)
  const top = [(rand() - 0.5) * 0.3, h * 0.78, (rand() - 0.5) * 0.3]
  limb(s, [0, -0.02, 0], top, 0.09, 0.05, 'pineBark')
  const pads = 4 + Math.floor(rand() * 2)
  for (let i = 0; i < pads; i += 1) {
    const a = (i / pads) * Math.PI * 2 + rand()
    const out = r * (0.35 + rand() * 0.35)
    const y = h * (0.66 + rand() * 0.2)
    const tip = [top[0] + Math.cos(a) * out, y, top[2] + Math.sin(a) * out]
    limb(s, [top[0] * 0.9, y - 0.25, top[2] * 0.9], tip, 0.035, 0.018, 'pineBark')
    for (let j = 0; j < 3; j += 1) {
      clump(s, tip[0] + (rand() - 0.5) * 0.3, tip[1] + rand() * 0.1, tip[2] + (rand() - 0.5) * 0.3, r * (0.3 + rand() * 0.1), j ? 'needle' : 'needleDark', rand, 0.5)
    }
  }
  clump(s, top[0], h * 0.9, top[2], r * 0.38, 'needle', rand, 0.6)
  s.ringY(0, 0.006, 0, r * 0.9, 18, true)
  return s
}

function shrub(s, x, y, z, r, seed, greens = ['plant', 'leaf', 'leafLight']) {
  const rand = rng(seed)
  const n = 7 + Math.floor(rand() * 4)
  for (let i = 0; i < n; i += 1) {
    const a = rand() * Math.PI * 2
    const d = Math.sqrt(rand()) * r * 0.75
    const rr = r * (0.38 + rand() * 0.22)
    const h = rr * 0.7 + (1 - d / r) * r * 0.35
    clump(s, x + Math.cos(a) * d, y + h, z + Math.sin(a) * d * 0.85, rr, h < r * 0.45 ? greens[0] : greens[rand() > 0.5 ? 1 : 2], rand, 0.8)
  }
  s.ringY(x, y + 0.006, z, r * 1.25, 20, true)
}

function hash2(x, z) {
  const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453
  return s - Math.floor(s)
}

function noise2(x, z) {
  const ix = Math.floor(x)
  const iz = Math.floor(z)
  const fx = x - ix
  const fz = z - iz
  const u = fx * fx * (3 - 2 * fx)
  const v = fz * fz * (3 - 2 * fz)
  const a = hash2(ix, iz)
  const b = hash2(ix + 1, iz)
  const c = hash2(ix, iz + 1)
  const d = hash2(ix + 1, iz + 1)
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v
}

function terrain(x, z, ridge) {
  let sum = 0
  let amp = 0.5
  let norm = 0
  let f = 1
  for (let i = 0; i < 4; i += 1) {
    const n = noise2(x * f, z * f)
    const r = ridge ? (1 - Math.abs(n * 2 - 1)) ** 2 : n
    sum += r * amp
    norm += amp
    amp *= 0.5
    f *= 2.03
  }
  return sum / norm
}

const clamp = (v) => Math.min(1, Math.max(0, v))
const smooth = (v) => v * v * (3 - 2 * v)

const SKY = 0xe8ecf9
const SUN = new THREE.Vector3(-0.75, 0.55, 0.35).normalize()

function mountainRange(r, baseY) {
  const geo = new THREE.PlaneGeometry(r.x1 - r.x0, r.z1 - r.z0, r.nx, r.nz)
  geo.rotateX(-Math.PI / 2)
  geo.translate((r.x0 + r.x1) / 2, baseY, (r.z0 + r.z1) / 2)
  const pos = geo.attributes.position
  const heights = new Float32Array(pos.count)
  const ramp = (a, b, v) => smooth(clamp((v - a) / (b - a)))
  for (let i = 0; i < pos.count; i += 1) {
    const x = pos.getX(i)
    const z = pos.getZ(i)
    const u = (z - r.z0) / (r.z1 - r.z0)
    const across = Math.sin(Math.PI * u) ** 0.6
    const ends = ramp(0, 16, x - r.x0) * ramp(0, 16, r.x1 - x)
    const swell = 0.45 + 0.55 * noise2(x * 0.03 + r.seed, r.seed * 0.7)
    const n = terrain(x * r.scale + r.seed, z * r.scale * 1.5, r.ridge)
    const h = r.height * across * ends * swell * (0.2 + 0.8 * n)
    heights[i] = h
    pos.setY(i, baseY - 0.02 + h)
  }
  geo.computeVertexNormals()

  const normal = geo.attributes.normal
  const shadow = new THREE.Color(r.shadow)
  const lit = new THREE.Color(r.lit)
  const snow = r.snow ? new THREE.Color(r.snow) : null
  const sky = new THREE.Color(SKY)
  const colors = new Float32Array(pos.count * 3)
  const n = new THREE.Vector3()
  const c = new THREE.Color()
  for (let i = 0; i < pos.count; i += 1) {
    n.fromBufferAttribute(normal, i)
    const k = heights[i] / r.height
    c.copy(shadow).lerp(lit, clamp(0.15 + 0.95 * n.dot(SUN)))
    if (snow) c.lerp(snow, ramp(r.snowLine, r.snowLine + 0.14, k) * ramp(0.5, 0.8, n.y))
    c.lerp(sky, clamp(r.haze + (1 - k) * 0.22))
    colors[i * 3] = c.r
    colors[i * 3 + 1] = c.g
    colors[i * 3 + 2] = c.b
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3))

  const cols = r.nx + 1
  const crest = []
  for (let ix = 0; ix < cols; ix += 1) {
    let best = ix
    for (let iz = 0; iz <= r.nz; iz += 1) {
      const i = iz * cols + ix
      if (heights[i] > heights[best]) best = i
    }
    crest.push(heights[best] > r.height * 0.12 ? [pos.getX(best), pos.getY(best) + 0.03, pos.getZ(best)] : null)
  }
  const soft = crest.map((p, i) => {
    if (!p) return null
    const near = [crest[i - 2], crest[i - 1], p, crest[i + 1], crest[i + 2]].filter(Boolean)
    const avg = (k) => near.reduce((s, q) => s + q[k], 0) / near.length
    return [p[0], Math.max(p[1], avg(1)), avg(2)]
  })
  const segments = []
  for (let i = 0; i < soft.length - 1; i += 1) if (soft[i] && soft[i + 1]) segments.push([soft[i], soft[i + 1]])

  const material = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true })
  const mesh = new THREE.Mesh(geo, material)
  mesh.renderOrder = -1
  return { mesh, crest: segments }
}

function cloudShadowTexture() {
  const size = 512
  const c = document.createElement('canvas')
  c.width = size
  c.height = size
  const g = c.getContext('2d')
  const blobs = [[0.2, 0.3, 0.16], [0.32, 0.36, 0.11], [0.68, 0.18, 0.13], [0.78, 0.64, 0.17], [0.88, 0.7, 0.1], [0.42, 0.78, 0.12]]
  for (const [bx, by, br] of blobs) {
    for (const ox of [-1, 0, 1]) {
      for (const oy of [-1, 0, 1]) {
        const x = (bx + ox) * size
        const y = (by + oy) * size
        const grd = g.createRadialGradient(x, y, 0, x, y, br * size)
        grd.addColorStop(0, 'rgba(48, 62, 120, 0.17)')
        grd.addColorStop(0.6, 'rgba(48, 62, 120, 0.09)')
        grd.addColorStop(1, 'rgba(48, 62, 120, 0)')
        g.fillStyle = grd
        g.beginPath()
        g.ellipse(x, y, br * size, br * size * 0.7, 0, 0, Math.PI * 2)
        g.fill()
      }
    }
  }
  const tex = new THREE.CanvasTexture(c)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.wrapS = THREE.RepeatWrapping
  tex.wrapT = THREE.RepeatWrapping
  tex.repeat.set(1.4, 1)
  return tex
}

function groundTexture(size, span) {
  const c = document.createElement('canvas')
  c.width = size
  c.height = size
  const g = c.getContext('2d')
  const px = size / span
  for (let i = 0; i <= span; i += 1) {
    const major = i % 5 === 0
    g.strokeStyle = major ? 'rgba(65, 87, 163, 0.2)' : 'rgba(65, 87, 163, 0.09)'
    g.lineWidth = major ? 1.6 : 1
    const p = Math.round(i * px) + 0.5
    g.beginPath()
    g.moveTo(p, 0)
    g.lineTo(p, size)
    g.moveTo(0, p)
    g.lineTo(size, p)
    g.stroke()
  }
  g.globalCompositeOperation = 'destination-in'
  const fade = g.createRadialGradient(size / 2, size / 2, size * 0.12, size / 2, size / 2, size * 0.5)
  fade.addColorStop(0, 'rgba(0, 0, 0, 1)')
  fade.addColorStop(1, 'rgba(0, 0, 0, 0)')
  g.fillStyle = fade
  g.fillRect(0, 0, size, size)
  const tex = new THREE.CanvasTexture(c)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.anisotropy = 8
  return tex
}

function drawTvScreen(canvas, logo) {
  const g = canvas.getContext('2d')
  const w = canvas.width
  const h = canvas.height
  const bg = g.createLinearGradient(0, 0, w, h)
  bg.addColorStop(0, '#1b2246')
  bg.addColorStop(1, '#0e1222')
  g.fillStyle = bg
  g.fillRect(0, 0, w, h)
  const glow = g.createRadialGradient(w * 0.5, h * 0.48, 10, w * 0.5, h * 0.48, w * 0.46)
  glow.addColorStop(0, 'rgba(65, 87, 163, 0.35)')
  glow.addColorStop(1, 'rgba(65, 87, 163, 0)')
  g.fillStyle = glow
  g.fillRect(0, 0, w, h)
  if (!logo) return
  const markH = h * 0.46
  const markW = markH * (500 / 540)
  const mx = (w - markW) / 2
  const my = h * 0.12
  g.drawImage(logo, 130, 70, 500, 540, mx, my, markW, markH)
  g.fillStyle = '#ffffff'
  g.textAlign = 'center'
  g.font = `700 ${Math.round(h * 0.09)}px Onest, sans-serif`
  g.fillText('HEX SPACE', w / 2, my + markH + h * 0.12)
}

function caseBox(s, w, h, d, x, y, z, material = 'steel', face = 1) {
  s.box(w, h, d, x, y, z, material)
  const ys = y - h / 2 + h * 0.62
  s.line(x - w / 2, ys, z - d / 2, x + w / 2, ys, z - d / 2, true)
  s.line(x - w / 2, ys, z + d / 2, x + w / 2, ys, z + d / 2, true)
  s.line(x - w / 2, ys, z - d / 2, x - w / 2, ys, z + d / 2, true)
  s.line(x + w / 2, ys, z - d / 2, x + w / 2, ys, z + d / 2, true)
  const fz = z + (face * d) / 2 + face * 0.012
  s.box(w * 0.28, 0.03, 0.024, x, ys + 0.06, fz, 'dark', { lines: false })
  s.box(0.05, 0.06, 0.02, x - w * 0.34, ys, fz, 'steel')
  s.box(0.05, 0.06, 0.02, x + w * 0.34, ys, fz, 'steel')
}

function drawerTray(s, w, h, d, material = 'hex', frontAxis = 'z') {
  const t = 0.018
  if (frontAxis === 'z') {
    s.box(w, t, d, 0, -h / 2 + t / 2, 0, 'paper')
    s.box(t, h, d, -w / 2 + t / 2, 0, 0, 'paper')
    s.box(t, h, d, w / 2 - t / 2, 0, 0, 'paper')
    s.box(w, h, t, 0, 0, -d / 2 + t / 2, 'paper')
    s.box(w + 0.02, h + 0.02, 0.028, 0, 0, d / 2 + 0.014, material)
    s.box(w * 0.36, 0.022, 0.03, 0, h * 0.18, d / 2 + 0.04, 'dark', { lines: false })
  } else {
    s.box(d, t, w, 0, -h / 2 + t / 2, 0, 'paper')
    s.box(d, h, t, 0, 0, -w / 2 + t / 2, 'paper')
    s.box(d, h, t, 0, 0, w / 2 - t / 2, 'paper')
    s.box(t, h, w, -d / 2 + t / 2, 0, 0, 'paper')
    s.box(0.028, h + 0.02, w + 0.02, d / 2 + 0.014, 0, 0, material)
    s.box(0.03, 0.022, w * 0.36, d / 2 + 0.04, h * 0.18, 0, 'dark', { lines: false })
  }
}

function bookRow(s, x0, x1, y, z, depth, seed = 1) {
  let x = x0 + 0.02
  let i = 0
  const mats = ['paper', 'hex', 'rug', 'paper', 'hexDeep', 'warm']
  while (x < x1 - 0.06) {
    const r = Math.abs(Math.sin(seed * 12.9 + i * 7.3))
    const w = 0.03 + r * 0.03
    const h = 0.17 + r * 0.1
    if (i % 7 === 5) {
      s.box(0.22, 0.05, depth * 0.8, Math.min(x + 0.11, x1 - 0.13), y + 0.025, z, 'paper')
      x += 0.26
    } else {
      s.box(w, h, depth * (0.75 + r * 0.2), x + w / 2, y + h / 2, z, mats[(i + seed) % mats.length])
      x += w + 0.004
    }
    i += 1
  }
}

function frameZ(s, x, y, w, h, z) {
  s.box(w, h, 0.025, x, y, z + 0.0125, 'paper')
  s.rectZ(x, y, z + 0.026, w - 0.07, h - 0.07, true)
  const bx = x - (w - 0.1) / 2
  const by = y - (h - 0.1) / 2 + 0.04
  s.line(bx, by, z + 0.026, bx + (w - 0.1) * 0.4, by + (h - 0.1) * 0.45, z + 0.026, true)
  s.line(bx + (w - 0.1) * 0.4, by + (h - 0.1) * 0.45, z + 0.026, bx + (w - 0.1) * 0.62, by + (h - 0.1) * 0.22, z + 0.026, true)
  s.line(bx + (w - 0.1) * 0.62, by + (h - 0.1) * 0.22, z + 0.026, bx + (w - 0.1) * 0.8, by + (h - 0.1) * 0.38, z + 0.026, true)
}

function frameX(s, x, y, z, d, h, side) {
  s.box(0.025, h, d, x - side * 0.0125, y, z, 'paper')
  s.rectX(x - side * 0.026, y, z, d - 0.07, h - 0.07, true)
  s.ringX(x - side * 0.026, y + h * 0.12, z - d * 0.12, Math.min(d, h) * 0.12, 10, true)
}

export function createHouse() {
  const root = new THREE.Group()
  const vehicle = new THREE.Group()
  const carBody = new THREE.Group()
  const carWheels = []
  vehicle.position.set(CX, 0, CZ)
  vehicle.rotation.order = 'YXZ'
  carBody.position.set(-CX, 0, -CZ)
  vehicle.add(carBody)
  const caravan = new THREE.Group()
  caravan.rotation.order = 'YXZ'
  const campSite = new THREE.Group()
  campSite.position.set(caravanEnd.x, ROAD_Y, caravanEnd.z)
  campSite.rotation.y = caravanEnd.yaw
  root.add(vehicle, caravan, campSite)
  const groups = {}
  const movers = []
  const bulbs = []

  function add(name, sketch, parent = root, options) {
    const g = sketch.build(name, options)
    parent.add(g)
    groups[name] = groups[name] || []
    groups[name].push(g)
    return g
  }

  function mover(name, sketch, position, apply, chapters, yaw = 0, parent = root) {
    const pivot = new THREE.Group()
    pivot.position.set(...position)
    pivot.rotation.y = yaw
    parent.add(pivot)
    add(name, sketch, pivot)
    movers.push({ pivot, apply, chapters, value: 0 })
    return pivot
  }

  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(22, 13),
    new THREE.MeshBasicMaterial({ map: shadowTexture(), transparent: true, depthWrite: false }),
  )
  shadow.rotation.x = -Math.PI / 2
  shadow.position.set(-1.5, YARD.top + 0.012, 0.8)
  shadow.renderOrder = 1
  root.add(shadow)

  const groundMaterial = new THREE.MeshBasicMaterial({ map: groundTexture(2048, 70), transparent: true, depthWrite: false })
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(70, 70), groundMaterial)
  ground.rotation.x = -Math.PI / 2
  ground.position.set(-1.5, YARD.top - 0.42, 0.8)
  ground.renderOrder = -2
  root.add(ground)
  const campGroundMaterial = new THREE.MeshBasicMaterial({ map: groundTexture(1024, 44), transparent: true, depthWrite: false })
  const campGround = new THREE.Mesh(new THREE.PlaneGeometry(44, 44), campGroundMaterial)
  campGround.rotation.x = -Math.PI / 2
  campGround.position.set(24.5, YARD.top - 0.42, 4.8)
  campGround.renderOrder = -2
  root.add(campGround)

  /* yard */

  const yard = new Sketch()
  {
    const { x0, x1, z0, z1, top } = YARD
    yard.box(x1 - x0, 0.4, z1 - z0, (x0 + x1) / 2, top - 0.2, (z0 + z1) / 2, 'lawn')
    yard.box(x1 - x0 + 0.02, 0.06, z1 - z0 + 0.02, (x0 + x1) / 2, top - 0.37, (z0 + z1) / 2, 'concrete', { lines: false })

    yard.box(2.6, 0.26, 1.0, -0.6, top + 0.13, Z1 + 0.17 + 0.5, 'paper')
    for (let i = 1; i < 5; i += 1) yard.line(-1.9, top + 0.262, Z1 + 0.17 + i * 0.2, 0.7, top + 0.262, Z1 + 0.17 + i * 0.2, true)
    yard.box(1.4, 0.13, 0.36, -0.6, top + 0.065, Z1 + 1.35, 'paper')
    for (let i = 0; i < 6; i += 1) {
      const z = Z1 + 2.0 + i * 0.95
      yard.box(0.62, 0.04, 0.42, -0.6 + (i % 2 ? 0.14 : -0.14), top + 0.02, z, 'paper', { yaw: (i % 3 - 1) * 0.08 })
    }

    const fx0 = x0 + 0.35
    const fx1 = x1 - 0.35
    const fz0 = z0 + 0.35
    const fz1 = z1 - 0.35
    const gaps = [[-9.75, -3.25], [-1.25, 0.05]]
    const inGap = (pa, pb) => gaps.some(([a, b]) => Math.max(a, Math.min(pa, pb)) < Math.min(b, Math.max(pa, pb)))
    const fenceH = 0.62
    const posts = new Set()
    const run = (ax, az, bx, bz, front) => {
      const len = Math.hypot(bx - ax, bz - az)
      const n = Math.max(1, Math.round(len / 1.3))
      for (let i = 0; i < n; i += 1) {
        const t0 = i / n
        const t1 = (i + 1) / n
        const pax = ax + (bx - ax) * t0
        const paz = az + (bz - az) * t0
        const pbx = ax + (bx - ax) * t1
        const pbz = az + (bz - az) * t1
        if (front && inGap(pax, pbx)) continue
        for (const [px, pz] of [[pax, paz], [pbx, pbz]]) {
          const key = `${px.toFixed(2)}:${pz.toFixed(2)}`
          if (posts.has(key)) continue
          posts.add(key)
          yard.box(0.08, fenceH, 0.08, px, top + fenceH / 2, pz, 'paper', { fine: true })
        }
        const mx = (pax + pbx) / 2
        const mz = (paz + pbz) / 2
        const horizontal = Math.abs(bx - ax) > Math.abs(bz - az)
        for (const y of [0.22, 0.5]) {
          if (horizontal) yard.box(Math.abs(pbx - pax), 0.05, 0.03, mx, top + y, mz, 'paper', { fine: true })
          else yard.box(0.03, 0.05, Math.abs(pbz - paz), mx, top + y, mz, 'paper', { fine: true })
        }
      }
    }
    run(fx0, fz0, fx1, fz0, false)
    run(fx0, fz0, fx0, fz1, false)
    run(fx1, fz0, fx1, fz1, false)
    run(fx0, fz1, fx1, fz1, true)

    const bushTones = [['plant', 'leaf', 'leafLight'], ['leafDeep', 'leaf', 'plant'], ['leaf', 'leafDark', 'leafLight']]
    ;[
      [-11.0, -5.2, 0.4], [-10.6, 0.2, 0.35], [-10.8, 3.4, 0.42], [8.2, -5.4, 0.38], [7.6, -0.8, 0.34],
      [7.4, 7.0, 0.4], [1.4, 4.6, 0.36], [2.4, 4.4, 0.3], [4.6, 6.6, 0.4], [-1.8, -5.6, 0.36],
      [6.2, 9.2, 0.42], [8.6, 9.3, 0.36], [1.8, 9.3, 0.34], [-1.9, 5.3, 0.28], [-11.4, -2.7, 0.34],
      [5.0, -5.6, 0.4], [-7.0, -5.4, 0.42], [-4.2, -5.8, 0.34], [2.0, -5.5, 0.36],
    ].forEach(([x, z, r], i) => shrub(yard, x, top, z, r * 1.25, i * 13.7 + 5, bushTones[i % 3]))

    const bed = (x, z, w, d, rows, cols, plant) => {
      yard.box(w, 0.2, d, x, top + 0.1, z, 'paper')
      yard.box(w - 0.08, 0.012, d - 0.08, x, top + 0.2, z, 'soil', { lines: false })
      for (let r = 0; r < rows; r += 1) {
        for (let c = 0; c < cols; c += 1) {
          const px = x - w / 2 + (w / cols) * (c + 0.5)
          const pz = z - d / 2 + (d / rows) * (r + 0.5)
          plant(px, pz, r * cols + c)
        }
      }
    }
    const flower = (px, pz, i) => {
      const h = 0.18 + ((i * 37) % 10) * 0.012
      const ox = Math.sin(i * 2.3) * 0.05
      yard.line(px, top + 0.2, pz, px + ox, top + 0.2 + h, pz, true)
      puff(yard, px + ox, top + 0.2 + h, pz, 0.05, ['bloom', 'warm', 'hex', 'bloom', 'paper'][i % 5])
      puff(yard, px, top + 0.25, pz + 0.04, 0.045, 'leaf')
    }
    const sprout = (px, pz) => puff(yard, px, top + 0.27, pz, 0.085, 'leaf')
    bed(4.7, Z1 + 0.5, 3.4, 0.44, 2, 9, flower)
    bed(-2.7, Z1 + 0.5, 1.2, 0.44, 2, 4, flower)
    bed(-12.2, -1.7, 1.6, 0.66, 2, 5, sprout)
    bed(-12.2, -0.4, 1.6, 0.66, 2, 5, (px, pz, i) => (i % 2 ? sprout(px, pz) : flower(px, pz, i)))

    for (const z of [-1.7, 1.9]) {
      yard.box(0.06, 1.75, 0.06, 8.7, top + 0.875, z, 'paper')
      yard.box(0.4, 0.04, 0.04, 8.7, top + 1.66, z, 'paper', { fine: true })
    }
    yard.line(8.7, top + 1.62, -1.7, 8.7, top + 1.62, 1.9, true)
    puff(yard, 9.75, top + 0.11, 6.6, 0.11, 'warm')
    yard.ringY(9.75, top + 0.006, 6.6, 0.12, 14, true)

    yard.cyl(-2.6, top + 0.9, 9.4, 0.035, 0.05, 1.8, 'steel', { n: 8 })
    yard.cyl(-2.6, top + 1.88, 9.4, 0.13, 0.09, 0.18, 'warm', { n: 8 })
    yard.cyl(-2.6, top + 1.995, 9.4, 0.0, 0.15, 0.05, 'dark', { n: 8 })
    yard.box(0.06, 0.9, 0.06, -10.3, top + 0.45, 9.3, 'paper')
    yard.box(0.28, 0.22, 0.42, -10.3, top + 1.0, 9.3, 'hex')
    yard.box(0.6, 0.04, 0.22, 3.6, top + 0.42, 5.9, 'paper')
    yard.box(0.6, 0.3, 0.04, 3.6, top + 0.6, 5.79, 'paper')
    for (const dx of [-0.25, 0.25]) yard.box(0.04, 0.42, 0.2, 3.6 + dx, top + 0.21, 5.9, 'steel', { fine: true })
  }
  add('yard', yard)

  /* living yard */

  const ambient = []
  function prop(sketch, position, update) {
    const pivot = new THREE.Group()
    pivot.position.set(...position)
    root.add(pivot)
    add('yard', sketch, pivot)
    if (update) ambient.push({ pivot, update })
    return pivot
  }
  const sway = (phase, amount = 1) => (p, t) => {
    p.rotation.z = Math.sin(t * 0.8 + phase) * 0.022 * amount
    p.rotation.x = Math.sin(t * 0.57 + phase * 1.7) * 0.014 * amount
  }

  const trees = {
    pine: pineTree,
    spruce: spruceTree,
    birch: birchTree,
    poplar: poplarTree,
    oak: (h, r, seed) => leafyTree(h, r, seed),
    autumn: (h, r, seed) => leafyTree(h, r, seed, { greens: ['autumn', 'autumnDeep', 'autumnLight'] }),
    apple: (h, r, seed) => leafyTree(h, r, seed, { fruit: 'apple' }),
    blossom: (h, r, seed) => leafyTree(h, r, seed, { greens: ['bloom', 'bloomDeep', 'paper'] }),
  }
  for (const [kind, x, z, h, r] of [
    ['spruce', -12.9, -7.1, 3.4, 0.85], ['birch', -11.1, -7.4, 2.9, 0.6], ['oak', -9.5, -7.0, 2.2, 0.85],
    ['poplar', -7.8, -7.5, 3.6, 0.45], ['autumn', -6.3, -7.2, 1.6, 0.7], ['pine', -4.6, -7.4, 2.9, 0.8],
    ['birch', -2.8, -7.6, 2.6, 0.55], ['apple', -0.9, -7.2, 1.6, 0.72], ['poplar', 0.9, -7.6, 3.2, 0.42],
    ['spruce', 2.6, -7.3, 2.8, 0.72], ['blossom', 4.5, -7.4, 1.5, 0.66], ['birch', 6.4, -7.1, 3.0, 0.6],
    ['pine', 8.3, -7.5, 2.4, 0.65], ['autumn', 10.2, -7.1, 1.8, 0.75],
    ['pine', -13.4, -3.6, 2.7, 0.8], ['spruce', -13.3, 1.4, 3.1, 0.8], ['apple', -13.0, 4.2, 1.5, 0.65],
    ['poplar', -12.9, 6.8, 3.0, 0.42], ['birch', -12.5, 8.9, 2.5, 0.5],
    ['oak', 10.3, -2.6, 2.0, 0.8], ['poplar', 10.6, 0.2, 2.9, 0.4], ['blossom', 10.0, 2.6, 1.6, 0.7],
    ['spruce', 10.4, 8.7, 2.4, 0.62],
  ]) {
    const stiff = kind === 'poplar' || kind === 'spruce' || kind === 'pine'
    prop(trees[kind](h, r, x * 3.1 + z * 7.7 + 100), [x, YARD.top, z], sway(x * 0.7 + z, stiff ? 0.8 : 1.1))
  }

  const backdrop = [campGroundMaterial]
  {
    const baseY = YARD.top - 0.42
    const ranges = [
      {
        x0: -80, x1: 75, z0: -42, z1: -24, nx: 230, nz: 36, height: 8.0, scale: 0.07, seed: 17, ridge: true,
        shadow: 0x9aa8d6, lit: 0xdde3f4, snow: 0xfbfcff, snowLine: 0.46, haze: 0.16, line: 0xaab6e0,
      },
      {
        x0: -60, x1: 56, z0: -22, z1: -12, nx: 116, nz: 14, height: 2.6, scale: 0.1, seed: 53, ridge: false,
        shadow: 0xb6cbc0, lit: 0xe2ece1, haze: 0.12, line: 0xaec2c2,
      },
    ]
    for (const r of ranges) {
      const { mesh, crest } = mountainRange(r, baseY)
      root.add(mesh)
      backdrop.push(mesh.material)
      const s = new Sketch()
      for (const [a, b] of crest) s.line(...a, ...b)
      add('mountains', s, root, { ink: r.line, width: 1.1 })
    }
  }

  {
    const tx = 8.9
    const tz = 5.5
    const s = leafyTree(3.6, 1.0, 41)
    s.cyl(0.55, 1.95, 0, 0.045, 0.065, 1.1, 'trunk', { axis: 'x', n: 7, fine: true })
    prop(s, [tx, YARD.top, tz])
    const sw = new Sketch()
    for (const dx of [-0.22, 0.22]) sw.line(dx, 0, 0, dx, -1.48, 0, true)
    sw.box(0.56, 0.04, 0.22, 0, -1.5, 0, 'hex')
    prop(sw, [tx + 0.8, YARD.top + 1.95, tz], (p, t) => { p.rotation.x = Math.sin(t * 1.5) * 0.3 })
  }

  ;[
    [-1.25, 0.5, 0.55, 'paper'], [-0.62, 0.38, 0.42, 'hex'], [0.0, 0.6, 0.4, 'warm'], [0.62, 0.36, 0.5, 'rug'], [1.3, 0.5, 0.62, 'paper'],
  ].forEach(([z, w, h, mat], i) => {
    const s = new Sketch()
    s.box(0.02, h, w, 0, -h / 2, 0, mat)
    for (const dz of [-w / 2 + 0.06, w / 2 - 0.06]) s.box(0.04, 0.05, 0.02, 0, 0, dz, 'dark', { lines: false })
    prop(s, [8.7, YARD.top + 1.62, z], (p, t) => {
      p.rotation.z = 0.06 + Math.sin(t * 1.9 + i * 1.3) * 0.13 + Math.sin(t * 3.4 + i) * 0.04
    })
  })

  const cloudTex = cloudShadowTexture()
  const clouds = new THREE.Mesh(
    new THREE.PlaneGeometry(YARD.x1 - YARD.x0, YARD.z1 - YARD.z0),
    new THREE.MeshBasicMaterial({ map: cloudTex, transparent: true, depthWrite: false }),
  )
  clouds.rotation.x = -Math.PI / 2
  clouds.position.set((YARD.x0 + YARD.x1) / 2, YARD.top + 0.006, (YARD.z0 + YARD.z1) / 2)
  clouds.renderOrder = 1
  root.add(clouds)
  ambient.push({ pivot: clouds, update: (p, t) => { cloudTex.offset.set(t * 0.009, t * 0.0035) } })

  /* shell */

  const shell = new Sketch()
  const cx = (X0 + X1) / 2
  const cz = (Z0 + Z1) / 2
  shell.box(X1 - X0 + 0.34, 0.3, Z1 - Z0 + 0.34, cx, -0.15, cz, 'wall')
  const driveEnd = YARD.z1 - 0.02
  shell.box(6.2, 0.05, driveEnd - Z1 - 0.17, -6.5, -0.275, (Z1 + 0.17 + driveEnd) / 2, 'concrete')
  for (let i = 1; i < 4; i += 1) shell.line(-9.6 + i * 1.55, -0.248, Z1 + 0.17, -9.6 + i * 1.55, -0.248, driveEnd, true)
  for (let z = Z1 + 1.52; z < driveEnd - 0.4; z += 1.55) shell.line(-9.6, -0.248, z, -3.4, -0.248, z, true)

  shell.box(6.2, 0.012, Z1 - Z0, -6.5, 0.006, cz, 'concrete', { lines: false })
  for (let i = 1; i < 4; i += 1) shell.line(-9.6 + i * 1.55, 0.014, Z0, -9.6 + i * 1.55, 0.014, Z1, true)
  for (let z = Z0 + 1.9; z < Z1; z += 1.9) shell.line(-9.6, 0.014, z, -3.4, 0.014, z, true)
  shell.box(5.6, 0.012, Z1 - Z0, -0.6, 0.006, cz, 'floor', { lines: false })
  for (let z = Z0 + 0.3; z < Z1; z += 0.3) shell.line(-3.4, 0.014, z, 2.2, 0.014, z, true)
  shell.box(4.4, 0.012, 3.8, 4.4, 0.006, -2.1, 'wall', { lines: false })
  for (let x = 2.2 + 0.55; x < X1; x += 0.55) shell.line(x, 0.014, Z0, x, 0.014, -0.2, true)
  for (let z = Z0 + 0.55; z < -0.2; z += 0.55) shell.line(2.2, 0.014, z, X1, 0.014, z, true)
  shell.box(4.4, 0.012, 3.8, 4.4, 0.006, 1.7, 'floor', { lines: false })
  for (let x = 2.2 + 0.3; x < X1; x += 0.3) shell.line(x, 0.014, -0.2, x, 0.014, Z1, true)

  function wall(w, h, d, x, y, z) {
    shell.box(w, h, d, x, y, z, 'wall')
    shell.box(w, 0.012, d, x, y + h / 2 + 0.006, z, 'hexDeep', { lines: false })
  }
  wall(X1 - X0 + T * 2, WH, T, cx, WH / 2, Z0 - T / 2)
  wall(T, WH, Z1 - Z0, X0 - T / 2, WH / 2, cz)
  wall(T, WH, Z1 - Z0, X1 + T / 2, WH / 2, cz)
  function wallZ(x, z0, z1) {
    wall(T, PH, z1 - z0, x, PH / 2, (z0 + z1) / 2)
  }

  function door(x, zA, zB, hinge, dir, angle) {
    const w = zB - zA
    for (const z of [zA - 0.03, zB + 0.03]) shell.box(T + 0.05, PH + 0.004, 0.06, x, PH / 2 + 0.002, z, 'paper')
    shell.box(T, 0.014, w, x, 0.019, (zA + zB) / 2, 'paper')
    const lw = w - 0.06
    const hx = x + dir * (T / 2 + 0.025)
    const hz = hinge < 0 ? zA + 0.03 : zB - 0.03
    const dvx = dir * Math.sin(angle)
    const dvz = -hinge * Math.cos(angle)
    const yaw = Math.atan2(-dvz, dvx)
    const at = (k) => [hx + dvx * k, hz + dvz * k]
    const [lx, lz] = at(lw / 2)
    shell.box(lw, PH - 0.01, 0.04, lx, (PH - 0.01) / 2 + 0.01, lz, 'paper', { yaw })
    shell.box(lw, 0.008, 0.04, lx, PH + 0.004, lz, 'hexDeep', { yaw, lines: false })
    shell.box(lw - 0.18, 0.86, 0.05, lx, 0.6, lz, 'paper', { yaw, fine: true })
    const [kx, kz] = at(lw - 0.1)
    shell.box(0.12, 0.022, 0.09, kx, 1.0, kz, 'steel', { yaw })
    for (const y of [0.25, 1.05]) shell.box(0.03, 0.1, 0.05, hx, y, hz, 'steel', { lines: false })
  }

  wallZ(-3.4, Z0, -2.3)
  wallZ(-3.4, -1.4, Z1)
  door(-3.4, -2.3, -1.4, -1, 1, 1.45)

  wallZ(2.2, Z0, -1.95)
  wallZ(2.2, -0.95, -0.2)
  door(2.2, -1.95, -0.95, 1, 1, 1.4)

  wallZ(2.2, -0.2, 0.6)
  wallZ(2.2, 1.5, Z1)
  door(2.2, 0.6, 1.5, -1, 1, 1.3)

  wall(4.4, PH, T, 4.4, PH / 2, -0.2)

  function windowZ(x, y, w, h) {
    const z = Z0 + 0.004
    shell.box(w, h, 0.02, x, y, z, 'glass', { lines: false })
    shell.rectZ(x, y, z + 0.012, w, h)
    shell.rectZ(x, y, z + 0.014, w - 0.1, h - 0.1)
    shell.line(x, y - h / 2 + 0.05, z + 0.014, x, y + h / 2 - 0.05, z + 0.014)
    shell.box(w + 0.06, 0.04, 0.14, x, y - h / 2 - 0.02, Z0 + 0.07, 'paper')
  }
  function windowX(x, y, z, d, h, side) {
    const xx = x - side * 0.004
    shell.box(0.02, h, d, xx, y, z, 'glass', { lines: false })
    shell.rectX(xx - side * 0.012, y, z, d, h)
    shell.rectX(xx - side * 0.014, y, z, d - 0.1, h - 0.1)
    shell.line(xx - side * 0.014, y - h / 2 + 0.05, z, xx - side * 0.014, y + h / 2 - 0.05, z)
    shell.box(0.14, 0.04, d + 0.16, x - side * 0.07, y - h / 2 - 0.02, z, 'paper')
  }
  windowZ(1.35, 1.55, 0.95, 1.2)
  windowX(X1, 1.5, -1.6, 0.9, 1.0, 1)
  windowX(X1, 1.55, 2.8, 0.95, 1.05, 1)
  windowX(X0, 2.05, 1.8, 1.2, 0.5, -1)

  windowZ(-6.6, 1.85, 1.5, 0.75)
  {
    const sx = -6.6
    const sy = 0.98
    const sz = Z0 + 0.19
    shell.box(1.7, 0.035, 0.34, sx, sy, sz, 'paper')
    for (const dx of [-0.7, 0.7]) {
      shell.box(0.03, 0.2, 0.03, sx + dx, sy - 0.115, Z0 + 0.03, 'steel', { fine: true })
      shell.box(0.03, 0.03, 0.3, sx + dx, sy - 0.03, Z0 + 0.18, 'steel', { fine: true })
    }
    caseBox(shell, 0.46, 0.24, 0.3, sx - 0.5, sy + 0.138, sz, 'hex', 1)
    caseBox(shell, 0.4, 0.2, 0.3, sx + 0.02, sy + 0.118, sz, 'steel', 1)
    caseBox(shell, 0.42, 0.26, 0.3, sx + 0.52, sy + 0.148, sz, 'hexDeep', 1)
  }

  add('shell', shell)

  /* car */

  const car = new Sketch()
  const hw = 0.95
  const zf = CZ - 2.4
  const zr = CZ + 2.4
  const zt = CZ + 1.3
  const zw = CZ - 1.25
  const slope = Math.atan2(0.18, 0.34)
  {
    const pts = []
    for (const y of [0.36, 0.68]) {
      const k = y < 0.5 ? 0.04 : 0
      pts.push([CX - hw + k, y, zf + 0.16 + k], [CX + hw - k, y, zf + 0.16 + k])
      pts.push([CX - hw + 0.12, y, zf + k * 2], [CX + hw - 0.12, y, zf + k * 2])
      pts.push([CX - hw + k, y, zr - 0.07], [CX + hw - k, y, zr - 0.07])
      pts.push([CX - hw + 0.09, y, zr - k], [CX + hw - 0.09, y, zr - k])
    }
    car.hull(pts, 'car')
  }
  {
    const pts = []
    for (const [y, zfront] of [[0.68, zf + 0.02], [1.02, zf + 0.2]]) {
      pts.push([CX - hw + 0.1, y, zfront], [CX + hw - 0.1, y, zfront])
      pts.push([CX - hw, y, zfront + 0.14], [CX + hw, y, zfront + 0.14])
      pts.push([CX - hw, y, zt], [CX + hw, y, zt])
    }
    car.hull(pts, 'car')
  }
  car.line(CX - 0.5, 1.022, zf + 0.35, CX - 0.55, 1.022, zw - 0.05, true)
  car.line(CX + 0.5, 1.022, zf + 0.35, CX + 0.55, 1.022, zw - 0.05, true)
  car.hull([
    [CX - 0.93, 1.02, zw], [CX + 0.93, 1.02, zw], [CX - 0.93, 1.02, zt], [CX + 0.93, 1.02, zt],
    [CX - 0.8, 1.8, zw + 0.68], [CX + 0.8, 1.8, zw + 0.68], [CX - 0.8, 1.8, zt], [CX + 0.8, 1.8, zt],
  ], 'glass')
  car.box(1.66, 0.05, zr - 0.08 - (zw + 0.62), CX, 1.825, (zr - 0.08 + zw + 0.62) / 2, 'car')
  for (const side of [-1, 1]) {
    car.hull([
      [CX + side * 0.93, 1.02, zt], [CX + side * 0.88, 1.02, zt], [CX + side * 0.93, 1.02, zr - 0.06], [CX + side * 0.88, 1.02, zr - 0.06],
      [CX + side * 0.8, 1.8, zt], [CX + side * 0.75, 1.8, zt], [CX + side * 0.8, 1.8, zr - 0.12], [CX + side * 0.75, 1.8, zr - 0.12],
    ], 'glass')
    car.box(0.07, 0.34, zr - zt - 0.05, CX + side * (hw - 0.035), 0.85, (zt + zr - 0.05) / 2, 'car')
    car.box(0.06, 0.24, 0.04, CX + side * 0.88, 0.86, zr - 0.04, 'hexDeep')
    for (const zp of [CZ + 0.1, zt - 0.05]) {
      car.line(CX + side * 0.936, 1.02, zp, CX + side * 0.806, 1.8, zp)
    }
    for (const zp of [zw + 0.1, CZ + 0.1, zt - 0.05]) car.line(CX + side * (hw + 0.004), 0.42, zp, CX + side * (hw + 0.004), 1.02, zp)
    car.box(0.02, 0.025, 0.16, CX + side * (hw + 0.01), 0.93, CZ - 0.15, 'dark', { lines: false })
    car.box(0.02, 0.025, 0.16, CX + side * (hw + 0.01), 0.93, zt - 0.3, 'dark', { lines: false })
    car.line(CX + side * (hw + 0.004), 0.6, zf + 0.2, CX + side * (hw + 0.004), 0.6, zr - 0.1, true)
    for (const zp of [CZ - 1.5, CZ + 1.45]) {
      const steer = new THREE.Group()
      steer.position.set(CX + side * 0.9, 0.4, zp)
      carBody.add(steer)
      const spin = new THREE.Group()
      steer.add(spin)
      const wheel = new Sketch()
      wheel.cyl(0, 0, 0, 0.4, 0.4, 0.26, 'dark', { axis: 'x', n: 24 })
      const face = side * 0.132
      wheel.ringX(face, 0, 0, 0.25, 20)
      wheel.ringX(face, 0, 0, 0.08, 10)
      for (let i = 0; i < 6; i += 1) {
        const a = (i / 6) * Math.PI * 2
        wheel.line(face, Math.sin(a) * 0.08, Math.cos(a) * 0.08, face, Math.sin(a) * 0.25, Math.cos(a) * 0.25)
      }
      add('car', wheel, spin)
      carWheels.push({ steer, spin, front: zp < CZ, side })
      for (let i = 0; i < 10; i += 1) {
        const a0 = (i / 10) * Math.PI
        const a1 = ((i + 1) / 10) * Math.PI
        car.line(CX + side * (hw + 0.005), 0.36 + Math.sin(a0) * 0.5, zp + Math.cos(a0) * 0.5, CX + side * (hw + 0.005), 0.36 + Math.sin(a1) * 0.5, zp + Math.cos(a1) * 0.5)
      }
    }
    car.box(0.16, 0.1, 0.18, CX + side * 1.0, 1.12, zw + 0.25, 'car')
    car.box(0.06, 0.06, 2.6, CX + side * 0.7, 1.88, CZ + 0.85, 'steel')
    car.box(0.1, 0.05, 1.9, CX + side * 1.0, 0.33, CZ + 0.05, 'steel')
  }
  car.box(0.9, 0.2, 0.02, CX, 0.84, zf + 0.1, 'dark', { pitch: slope })
  for (let i = 0; i < 3; i += 1) car.line(CX - 0.4, 0.78 + i * 0.06, zf + 0.075 + i * 0.033, CX + 0.4, 0.78 + i * 0.06, zf + 0.075 + i * 0.033, true)
  car.box(0.3, 0.09, 0.03, CX - 0.63, 0.9, zf + 0.13, 'warm', { pitch: slope })
  car.box(0.3, 0.09, 0.03, CX + 0.63, 0.9, zf + 0.13, 'warm', { pitch: slope })
  car.box(1.78, 0.14, 0.12, CX, 0.45, zf + 0.03, 'steel')
  car.box(0.42, 0.1, 0.012, CX, 0.45, zf - 0.035, 'paper')
  car.box(1.7, 0.12, 0.14, CX, 0.45, zr, 'steel')
  car.cyl(CX, 0.48, zr + 0.1, 0.05, 0.05, 0.07, 'dark', { n: 12 })
  add('car', car, carBody)

  /* roof rack */

  const roof = new Sketch()
  {
    const y = 1.96
    const w = 1.5
    const d = 2.3
    const zc = CZ + 1.0
    for (const side of [-1, 1]) for (const zz of [zc - d / 2 + 0.15, zc + d / 2 - 0.15]) roof.box(0.08, 0.05, 0.1, CX + side * 0.7, 1.935, zz, 'dark')
    roof.box(w, 0.04, 0.05, CX, y, zc - d / 2, 'steel')
    roof.box(w, 0.04, 0.05, CX, y, zc + d / 2, 'steel')
    roof.box(0.05, 0.04, d, CX - w / 2, y, zc, 'steel')
    roof.box(0.05, 0.04, d, CX + w / 2, y, zc, 'steel')
    for (let i = 1; i < 5; i += 1) roof.box(w, 0.025, 0.04, CX, y, zc - d / 2 + (i * d) / 5, 'steel')
    caseBox(roof, 0.72, 0.32, 0.92, CX - 0.36, y + 0.18, zc + 0.55, 'hex', 1)
    roof.hexZ(CX - 0.36, y + 0.2, zc + 1.024, 0.07)
    caseBox(roof, 0.6, 0.26, 0.6, CX + 0.4, y + 0.15, zc + 0.7, 'steel', 1)
    roof.cyl(CX, y + 0.18, zc - 0.65, 0.16, 0.16, 1.3, 'rug', { axis: 'x', n: 14 })
    for (const dx of [-0.4, 0, 0.4]) roof.ringX(CX + dx, y + 0.18, zc - 0.65, 0.163, 14, true)
    roof.box(0.12, 0.1, 0.42, CX + 0.6, y + 0.07, zc - 0.05, 'dark')
    roof.box(1.2, 0.07, 0.06, CX, y + 0.055, zc - d / 2, 'warm')
  }
  add('roof', roof, carBody)

  /* trunk */

  const trunk = new Sketch()
  {
    const tw = 1.72
    const th = 0.34
    const td = 1.02
    const ty = 0.85
    const tz = CZ + 1.82
    const wall = 0.05
    const rail = 0.035
    trunk.box(tw, rail, td, CX, ty - th / 2 + rail / 2, tz, 'steel')
    trunk.box(tw, rail, td, CX, ty + th / 2 - rail / 2, tz, 'steel')
    trunk.box(tw, th, wall, CX, ty, tz - td / 2 + wall / 2, 'steel')
    trunk.box(wall, th, td, CX - tw / 2 + wall / 2, ty, tz, 'steel')
    trunk.box(wall, th, td, CX + tw / 2 - wall / 2, ty, tz, 'steel')
    trunk.box(wall, th - rail * 2, td - wall, CX, ty, tz + wall / 2, 'steel')
  }
  caseBox(trunk, 0.6, 0.42, 0.55, CX - 0.5, 1.23, CZ + 1.9, 'steel', 1)
  trunk.hexZ(CX - 0.5, 1.2, CZ + 2.19, 0.08)
  trunk.box(0.3, 0.34, 0.26, CX + 0.12, 1.19, CZ + 2.0, 'hex')
  trunk.cyl(CX + 0.12, 1.385, CZ + 2.0, 0.04, 0.04, 0.05, 'dark', { n: 10 })
  trunk.box(0.34, 0.16, 0.36, CX + 0.6, 1.1, CZ + 1.95, 'paper')
  add('trunk', trunk, carBody)

  const trunkFront = CZ + 1.82 + 0.51
  const trunkSlide = 0.48
  {
    const dw = 0.7
    const dh = 0.24
    const dd = 0.86
    const s = new Sketch()
    drawerTray(s, dw, dh, dd, 'hex')
    const bed = -dh / 2 + 0.036
    s.box(dw - 0.08, 0.018, dd - 0.12, 0, bed - 0.009, 0, 'foam', { lines: false })
    s.box(0.46, 0.045, 0.36, 0.04, bed + 0.022, 0.08, 'steel')
    s.ringY(-0.08, bed + 0.048, 0.08, 0.08, 14)
    s.ringY(0.16, bed + 0.048, 0.08, 0.08, 14)
    s.cyl(-0.08, bed + 0.09, 0.08, 0.055, 0.065, 0.09, 'steel', { n: 12 })
    s.box(0.18, 0.06, 0.26, -0.22, bed + 0.03, -0.18, 'paper')
    s.box(0.18, 0.06, 0.26, 0.02, bed + 0.03, -0.18, 'paper')
    const face = dd / 2 + 0.028
    mover('trunk', s, [CX - 0.415, 0.85, trunkFront - face], (p, k) => { p.position.z = trunkFront - face + k * trunkSlide }, ['road', 'site'], 0, carBody)
  }
  {
    const dw = 0.7
    const dh = 0.24
    const dd = 0.86
    const s = new Sketch()
    drawerTray(s, dw, dh, dd, 'hex')
    const bed = -dh / 2 + 0.036
    s.box(dw - 0.08, 0.018, dd - 0.12, 0, bed - 0.009, 0, 'foam', { lines: false })
    s.box(0.24, 0.014, 0.34, -0.16, bed + 0.007, -0.14, 'steel')
    for (const dx of [-0.08, 0.08]) s.box(0.014, 0.045, 0.34, -0.16 + dx, bed + 0.036, -0.14, 'steel')
    const plate = 0.095
    for (let i = 0; i < 6; i += 1) {
      const z = -0.26 + i * 0.05
      s.cyl(-0.14, bed + plate, z, plate, plate * 0.9, 0.032, i % 2 ? 'paper' : 'hex', { axis: 'z', n: 24 })
      s.ringZ(-0.14, bed + plate, z + 0.018, plate * 1.04, 20, true)
    }
    for (let i = 0; i < 3; i += 1) s.cyl(0.16, bed + 0.02 + i * 0.028, -0.18, 0.085, 0.055, 0.042, 'paper', { n: 18 })
    s.cyl(0.12, bed + 0.035, 0.04, 0.035, 0.035, 0.07, 'hex', { n: 14 })
    s.box(0.28, 0.026, 0.28, 0.1, bed + 0.013, 0.2, 'paper')
    for (let i = 0; i < 4; i += 1) s.line(-0.02 + i * 0.06, bed + 0.027, 0.08, -0.02 + i * 0.06, bed + 0.027, 0.32, true)
    const face = dd / 2 + 0.028
    mover('trunk', s, [CX + 0.415, 0.85, trunkFront - face], (p, k) => { p.position.z = trunkFront - face + k * trunkSlide }, ['road', 'site'], 0, carBody)
  }
  {
    const s = new Sketch()
    s.hull([
      [-0.92, 0, 0], [0.92, 0, 0], [-0.92, 0, 0.07], [0.92, 0, 0.07],
      [-0.92, -1.14, 0.1], [0.92, -1.14, 0.1], [-0.92, -1.14, 0.17], [0.92, -1.14, 0.17],
    ], 'car')
    s.hull([
      [-0.82, -0.08, 0.086], [0.82, -0.08, 0.086], [-0.82, -0.56, 0.13], [0.82, -0.56, 0.13],
      [-0.82, -0.08, 0.1], [0.82, -0.08, 0.1], [-0.82, -0.56, 0.144], [0.82, -0.56, 0.144],
    ], 'glass')
    s.line(-0.05, -0.5, 0.132, -0.5, -0.36, 0.12, true)
    s.box(0.5, 0.05, 0.016, 0, -0.78, 0.168, 'steel')
    s.box(0.42, 0.1, 0.012, 0, -0.96, 0.186, 'paper', { pitch: 0.087 })
    s.hexZ(0, -0.68, 0.16, 0.045)
    mover('car', s, [CX, 1.8, zr - 0.1], (p, k) => { p.rotation.x = -k * 1.95 }, ['road', 'camp', 'outro', 'site'], 0, carBody)
  }
  {
    const s = new Sketch()
    s.box(0.28, 0.026, 0.48, 0.14, 0, 0, 'steel')
    for (let r = 0; r < 3; r += 1) for (let c = 0; c < 5; c += 1) s.line(0.06 + r * 0.07, 0.014, -0.18 + c * 0.09, 0.06 + r * 0.07, 0.014, -0.13 + c * 0.09, true)
    mover('table', s, [CX + hw + 0.01, 1.0, CZ + 1.7], (p, k) => { p.rotation.z = -Math.PI / 2 + k * (Math.PI / 2) }, ['road', 'camp', 'site'], 0, carBody)
  }

  /* camp corner */

  const camp = new Sketch()
  {
    const yaw = -0.55
    const P = placer(-4.25, 2.3, yaw)
    const at = (lx, ly, lz) => { const [x, z] = P(lx, lz); return [x, ly, z] }
    for (const sx of [-0.25, 0.25]) {
      camp.line(...at(sx, 0, -0.25), ...at(sx, 0.45, 0.25))
      camp.line(...at(sx, 0, 0.25), ...at(sx, 0.45, -0.25))
      camp.line(...at(sx, 0.45, -0.25), ...at(sx, 0.95, -0.38))
    }
    const [sx0, sz0] = P(0, 0)
    camp.box(0.52, 0.03, 0.5, sx0, 0.45, sz0, 'hex', { yaw })
    const [bx, bz] = P(0, -0.32)
    camp.box(0.52, 0.46, 0.03, bx, 0.7, bz, 'hex', { yaw, pitch: -0.25 })
  }
  camp.box(0.36, 0.02, 0.46, -4.0, 0.012, 3.05, 'hexDeep', { yaw: 0.3 })
  camp.box(0.36, 0.02, 0.46, -4.45, 0.032, 3.1, 'hex', { yaw: -0.2 })
  camp.cyl(-3.75, 0.15, 1.6, 0.08, 0.1, 0.3, 'steel', { n: 10 })
  camp.cyl(-3.75, 0.36, 1.6, 0.06, 0.06, 0.12, 'warm', { n: 10 })
  caseBox(camp, 0.62, 0.36, 0.42, -3.84, 0.18, 0.55, 'hexDeep', 1)
  caseBox(camp, 0.56, 0.3, 0.4, -3.84, 0.51, 0.55, 'hex', 1)
  camp.hexZ(-3.84, 0.54, 0.762, 0.06)
  add('camp', camp)

  /* workshop wall */

  const wallS = new Sketch()
  const wx = X0 + 0.008
  wallS.box(0.66, 0.05, 2.4, -9.27, 0.92, -2.2, 'paper')
  for (const [dx, dz] of [[-0.28, -1.15], [0.28, -1.15], [-0.28, 1.15], [0.28, 1.15]]) wallS.box(0.05, 0.895, 0.05, -9.27 + dx, 0.4475, -2.2 + dz, 'steel')
  wallS.box(0.6, 0.03, 2.3, -9.27, 0.22, -2.2, 'steel')
  caseBox(wallS, 0.5, 0.26, 0.42, -9.27, 0.365, -2.9, 'hex', 1)
  caseBox(wallS, 0.5, 0.22, 0.42, -9.27, 0.345, -1.6, 'steel', 1)
  wallS.box(0.6, 0.24, 0.8, -9.28, 0.775, -1.55, 'hex')
  wallS.line(-8.974, 0.775, -1.95, -8.974, 0.775, -1.15)
  wallS.box(0.02, 0.02, 0.24, -8.97, 0.83, -1.55, 'dark', { lines: false })
  wallS.box(0.02, 0.02, 0.24, -8.97, 0.71, -1.55, 'dark', { lines: false })
  caseBox(wallS, 0.42, 0.18, 0.5, -9.27, 1.035, -2.9, 'hexDeep', 1)
  wallS.box(0.22, 0.16, 0.08, -9.12, 1.025, -2.2, 'dark')
  wallS.cyl(-9.07, 0.97, -1.95, 0.025, 0.025, 0.18, 'steel', { axis: 'x', n: 8 })
  wallS.cyl(-9.35, 0.995, -1.75, 0.05, 0.045, 0.1, 'paper', { n: 10 })
  for (let row = 0; row < 3; row += 1) {
    for (let col = 0; col < 4; col += 1) {
      const z = -3.15 + col * 0.5
      const y = 1.27 + row * 0.32
      wallS.box(0.012, 0.287, 0.475, wx, y, z, 'steel')
      for (let r = -1; r <= 1; r += 1) for (let c = -2; c <= 2; c += 1) wallS.line(wx + 0.008, y + r * 0.08, z + c * 0.085 - 0.025, wx + 0.008, y + r * 0.08, z + c * 0.085 + 0.025, true)
    }
  }
  const tx = wx + 0.006
  for (let i = 0; i < 6; i += 1) wallS.box(0.012, 0.16 + i * 0.022, 0.026, tx + 0.006, 1.62 - i * 0.011, -3.32 + i * 0.06, 'steel')
  for (let i = 0; i < 5; i += 1) {
    wallS.box(0.03, 0.02, 0.02, tx + 0.015, 1.62, -2.82 + i * 0.07, 'dark', { lines: false })
    wallS.cyl(tx + 0.03, 1.55, -2.82 + i * 0.07, 0.016, 0.016, 0.1, 'hexDeep', { n: 8 })
    wallS.line(tx + 0.03, 1.5, -2.82 + i * 0.07, tx + 0.03, 1.36, -2.82 + i * 0.07)
  }
  wallS.box(0.03, 0.3, 0.03, tx + 0.02, 1.6, -2.15, 'paper')
  wallS.box(0.05, 0.06, 0.16, tx + 0.03, 1.76, -2.15, 'steel')
  wallS.cyl(tx + 0.025, 1.92, -1.65, 0.07, 0.07, 0.04, 'hex', { axis: 'x', n: 14 })
  for (let i = 0; i < 4; i += 1) {
    const z = -3.3 + i * 0.5
    wallS.cyl(tx + 0.008, 1.98, z, 0.022, 0.022, 0.016, 'dark', { axis: 'x', n: 10 })
    wallS.line(tx + 0.016, 1.98, z, tx + 0.06, 1.93, z)
  }
  wallS.line(tx + 0.06, 1.93, -3.3, tx + 0.06, 1.86, -3.3)
  wallS.ringX(tx + 0.06, 1.79, -3.3, 0.07, 12)
  wallS.box(0.5, 0.7, 0.76, -9.33, 0.43, -0.4, 'hexDeep')
  wallS.box(0.5, 0.04, 0.76, -9.33, 0.96, -0.4, 'hexDeep')
  for (const dz of [-0.37, 0.37]) wallS.box(0.5, 0.16, 0.02, -9.33, 0.86, -0.4 + dz, 'hexDeep')
  wallS.box(0.02, 0.16, 0.72, -9.57, 0.86, -0.4, 'hexDeep')
  for (const y of [0.24, 0.44, 0.64]) {
    wallS.line(-9.078, y, -0.76, -9.078, y, -0.04)
    wallS.box(0.02, 0.018, 0.22, -9.07, y + 0.07, -0.4, 'dark', { lines: false })
  }
  for (const dz of [-0.32, 0.32]) for (const dx of [-0.2, 0.2]) wallS.cyl(-9.33 + dx, 0.04, -0.4 + dz, 0.04, 0.04, 0.05, 'dark', { axis: 'z', n: 10 })
  wallS.box(0.32, 0.6, 0.76, X0 + 0.16, 1.72, -0.4, 'hex')
  wallS.line(X0 + 0.322, 1.42, -0.4, X0 + 0.322, 2.02, -0.4)
  wallS.box(0.02, 0.12, 0.02, X0 + 0.33, 1.72, -0.46, 'dark', { lines: false })
  wallS.box(0.02, 0.12, 0.02, X0 + 0.33, 1.72, -0.34, 'dark', { lines: false })
  wallS.hexX(X0 + 0.322, 1.85, -0.6, 0.06, true)
  for (const [z, m] of [[0.75, 'hexDeep'], [1.0, 'hex']]) {
    wallS.box(0.18, 0.45, 0.32, -9.4, 0.225, z, m)
    wallS.box(0.05, 0.05, 0.12, -9.4, 0.475, z - 0.06, 'dark')
  }
  for (let i = 0; i < 3; i += 1) {
    wallS.cyl(-9.15, 0.11 + i * 0.22, 2.65, 0.33, 0.33, 0.22, 'dark', { n: 22 })
    wallS.ringY(-9.15, 0.221 + i * 0.22, 2.65, 0.19, 16)
  }
  add('wall', wallS)
  {
    const s = new Sketch()
    drawerTray(s, 0.7, 0.12, 0.46, 'hex', 'x')
    s.box(0.42, 0.03, 0.64, 0, -0.027, 0, 'foam', { lines: false })
    for (let i = 0; i < 5; i += 1) s.box(0.24 - i * 0.02, 0.012, 0.03, -0.04, -0.006, -0.25 + i * 0.07, 'steel')
    s.box(0.06, 0.014, 0.2, 0.12, -0.005, 0.15, 'steel')
    s.box(0.18, 0.014, 0.05, -0.05, -0.005, 0.22, 'steel')
    mover('wall', s, [-9.33, 0.86, -0.4], (p, k) => { p.position.x = -9.33 + k * 0.38 }, ['wall'])
  }

  /* cases rack */

  const rack = new Sketch()
  {
    const x0 = -5.25
    const x1 = -3.75
    const za = -3.88
    const zb = -3.38
    for (const x of [x0, x1]) for (const z of [za, zb]) rack.box(0.04, 2.25, 0.04, x, 1.125, z, 'steel')
    for (const y of [0.12, 0.76, 1.4, 2.04]) rack.box(1.54, 0.03, 0.52, (x0 + x1) / 2, y, (za + zb) / 2, 'steel')
    const zc = (za + zb) / 2
    caseBox(rack, 0.62, 0.42, 0.44, -4.85, 0.345, zc, 'dark', 1)
    caseBox(rack, 0.68, 0.4, 0.44, -4.15, 0.335, zc, 'steel', 1)
    caseBox(rack, 0.44, 0.3, 0.4, -5.0, 0.925, zc, 'hex', 1)
    caseBox(rack, 0.44, 0.3, 0.4, -4.5, 0.925, zc, 'steel', 1)
    caseBox(rack, 0.4, 0.36, 0.4, -4.02, 0.955, zc, 'hexDeep', 1)
    caseBox(rack, 1.0, 0.22, 0.4, -4.72, 1.525, zc, 'steel', 1)
    caseBox(rack, 0.32, 0.26, 0.36, -3.98, 1.545, zc, 'hex', 1)
    caseBox(rack, 0.5, 0.2, 0.36, -4.9, 2.155, zc, 'hexDeep', 1)
    caseBox(rack, 0.36, 0.16, 0.34, -4.25, 2.135, zc, 'steel', 1)
    rack.hexZ(-4.85, 0.36, zc + 0.235, 0.07)
    rack.hexZ(-4.02, 0.97, zc + 0.215, 0.06)

    caseBox(rack, 0.5, 0.95, 0.44, -3.88, 0.555, -2.55, 'dark', 1)
    rack.hexZ(-3.88, 0.75, -2.318, 0.08)
    rack.box(0.3, 0.03, 0.03, -3.88, 1.05, -2.55, 'steel')
    for (const dx of [-0.18, 0.18]) rack.cyl(-3.88 + dx, 0.04, -2.4, 0.04, 0.04, 0.05, 'dark', { axis: 'x', n: 10 })

    rack.box(0.8, 0.3, 0.55, -4.55, 0.16, -2.65, 'steel')
    rack.box(0.74, 0.02, 0.49, -4.55, 0.315, -2.65, 'foam', { lines: false })
    rack.box(0.2, 0.06, 0.13, -4.72, 0.355, -2.66, 'steel')
    rack.cyl(-4.72, 0.375, -2.52, 0.05, 0.05, 0.12, 'steel', { axis: 'z', n: 12 })
    rack.box(0.12, 0.05, 0.18, -4.4, 0.35, -2.7, 'steel')
    rack.box(0.12, 0.05, 0.18, -4.25, 0.35, -2.7, 'steel')
  }
  add('rack', rack)
  {
    const s = new Sketch()
    s.box(0.8, 0.12, 0.55, 0, 0.06, 0.275, 'steel')
    s.box(0.74, 0.03, 0.49, 0, -0.008, 0.275, 'foam', { lines: false })
    s.box(0.24, 0.03, 0.022, 0, 0.07, 0.56, 'dark', { lines: false })
    mover('rack', s, [-4.55, 0.31, -2.925], (p, k) => { p.rotation.x = -k * 1.75 }, ['rack'])
  }

  /* living room */

  const living = new Sketch()
  living.box(3.0, 0.016, 2.6, -0.65, 0.02, -1.0, 'rug')
  living.rectY(-0.65, 0.03, -1.0, 2.7, 2.3, true)
  for (let i = 0; i < 15; i += 1) {
    const x = -2.05 + i * 0.2
    living.line(x, 0.03, -2.3, x, 0.03, -2.38, true)
    living.line(x, 0.03, 0.3, x, 0.03, 0.38, true)
  }

  for (const dx of [-1.0, 1.0]) for (const dz of [0.06, 0.36]) living.box(0.04, 0.1, 0.04, -0.65 + dx, 0.05, Z0 + dz, 'dark', { lines: false })
  living.box(2.2, 0.42, 0.42, -0.65, 0.31, Z0 + 0.21, 'paper')
  for (let i = 0; i < 4; i += 1) {
    const x = -0.65 - 0.825 + i * 0.55
    living.box(0.53, 0.38, 0.02, x, 0.31, Z0 + 0.43, 'hex')
    living.box(0.16, 0.016, 0.02, x, 0.45, Z0 + 0.446, 'dark', { lines: false })
  }
  living.box(0.9, 0.07, 0.1, -0.65, 0.555, Z0 + 0.12, 'dark')
  living.cyl(-1.5, 0.6, Z0 + 0.22, 0.08, 0.065, 0.16, 'paper', { n: 12 })
  blob(living, -1.5, 0.78, Z0 + 0.22, 0.11)
  living.box(0.24, 0.04, 0.18, 0.2, 0.54, Z0 + 0.24, 'hex', { yaw: 0.15 })
  living.box(0.2, 0.035, 0.16, 0.2, 0.578, Z0 + 0.24, 'paper', { yaw: -0.1 })

  {
    const bx = -2.55
    const bw = 0.8
    const bd = 0.32
    const bh = 2.0
    const bz = Z0 + bd / 2
    living.box(0.03, bh, bd, bx - bw / 2 + 0.015, bh / 2, bz, 'paper')
    living.box(0.03, bh, bd, bx + bw / 2 - 0.015, bh / 2, bz, 'paper')
    living.box(bw, 0.02, bd, bx, bh / 2, Z0 + 0.01, 'paper', { lines: false })
    living.box(bw, bh, 0.012, bx, bh / 2, Z0 + 0.006, 'paper')
    const shelves = [0.06, 0.48, 0.9, 1.32, 1.74, 1.99]
    shelves.forEach((y, i) => {
      living.box(bw - 0.06, 0.025, bd - 0.01, bx, y, bz, 'paper')
      if (i < shelves.length - 1) bookRow(living, bx - bw / 2 + 0.03, bx + bw / 2 - 0.03, y + 0.0125, bz, bd - 0.06, i + 2)
    })
  }
  frameZ(living, -1.74, 1.35, 0.36, 0.46, Z0)
  frameZ(living, -1.74, 1.88, 0.3, 0.36, Z0)

  living.box(2.4, 0.3, 0.92, -0.65, 0.21, 0.55, 'rug')
  living.box(2.4, 0.52, 0.2, -0.65, 0.68, 0.91, 'rug')
  for (const x of [-1.75, 0.45]) living.box(0.2, 0.62, 0.92, x, 0.37, 0.55, 'rug')
  for (const x of [-1.3, -0.65, 0.0]) {
    living.box(0.64, 0.12, 0.72, x, 0.42, 0.43, 'paper')
    living.box(0.62, 0.42, 0.16, x, 0.76, 0.74, 'paper', { pitch: 0.18 })
  }
  living.box(0.34, 0.3, 0.1, -1.37, 0.66, 0.6, 'hex', { pitch: 0.3, yaw: -0.35 })
  living.box(0.34, 0.3, 0.1, 0.07, 0.66, 0.6, 'hexDeep', { pitch: 0.3, yaw: 0.35 })
  living.box(0.26, 0.05, 0.94, 0.45, 0.705, 0.55, 'hex')
  for (const x of [-1.75, 0.45]) for (const z of [0.15, 0.95]) living.box(0.05, 0.06, 0.05, x, 0.03, z, 'dark', { lines: false })

  living.cyl(-0.65, 0.38, -0.85, 0.48, 0.48, 0.04, 'paper', { n: 28 })
  living.cyl(-0.65, 0.18, -0.85, 0.05, 0.05, 0.32, 'steel', { n: 10 })
  living.cyl(-0.65, 0.012, -0.85, 0.24, 0.24, 0.02, 'steel', { n: 18 })
  living.box(0.26, 0.04, 0.19, -0.85, 0.42, -0.9, 'hex', { yaw: 0.2 })
  living.box(0.22, 0.035, 0.17, -0.84, 0.4575, -0.9, 'paper', { yaw: 0.05 })
  living.cyl(-0.45, 0.445, -0.7, 0.045, 0.04, 0.09, 'paper', { n: 12 })
  living.cyl(-0.55, 0.45, -1.08, 0.06, 0.05, 0.1, 'paper', { n: 10 })
  blob(living, -0.55, 0.58, -1.08, 0.09)

  {
    const yaw = 2.214
    const P = placer(-2.5, -0.75, yaw)
    const part = (w, h, d, lx, y, lz, mat, opts = {}) => {
      const [x, z] = P(lx, lz)
      living.box(w, h, d, x, y, z, mat, { yaw, ...opts })
    }
    part(0.8, 0.36, 0.76, 0, 0.22, 0.04, 'rug')
    part(0.8, 0.5, 0.18, 0, 0.62, -0.33, 'rug')
    part(0.14, 0.54, 0.8, -0.43, 0.31, 0, 'rug')
    part(0.14, 0.54, 0.8, 0.43, 0.31, 0, 'rug')
    part(0.62, 0.1, 0.56, 0, 0.45, 0.08, 'paper')
    part(0.3, 0.26, 0.1, 0.1, 0.62, -0.2, 'hex', { pitch: -0.3 })
  }

  living.cyl(0.85, 0.53, 0.55, 0.24, 0.24, 0.03, 'paper', { n: 18 })
  living.cyl(0.85, 0.26, 0.55, 0.03, 0.03, 0.52, 'steel', { n: 8 })
  living.cyl(0.85, 0.01, 0.55, 0.16, 0.16, 0.02, 'steel', { n: 14 })
  living.cyl(0.85, 0.6, 0.55, 0.06, 0.08, 0.11, 'paper', { n: 10 })
  living.cyl(0.85, 0.71, 0.55, 0.01, 0.01, 0.12, 'steel', { n: 6, lines: false })
  living.cyl(0.85, 0.86, 0.55, 0.11, 0.16, 0.2, 'warm', { n: 14 })

  living.cyl(-2.15, 0.015, 0.75, 0.17, 0.17, 0.03, 'steel', { n: 14 })
  living.cyl(-2.15, 0.765, 0.75, 0.015, 0.015, 1.47, 'steel', { n: 6 })
  living.cyl(-2.15, 1.65, 0.75, 0.16, 0.24, 0.3, 'warm', { n: 16 })

  living.cyl(0.55, 0.19, -1.75, 0.24, 0.24, 0.38, 'hex', { n: 18 })
  living.ringY(0.55, 0.2, -1.75, 0.243, 18, true)
  living.box(0.1, 0.03, 0.24, -0.05, 0.035, -0.3, 'paper', { yaw: 0.2 })
  living.box(0.1, 0.03, 0.24, 0.08, 0.035, -0.28, 'paper', { yaw: -0.1 })

  for (const x of [0.67, 2.0]) {
    living.box(0.18, 2.18, 0.08, x, 1.2, Z0 + 0.07, 'paper')
    for (let i = -1; i <= 1; i += 1) living.line(x + i * 0.05, 0.12, Z0 + 0.112, x + i * 0.05, 2.28, Z0 + 0.112, true)
  }
  living.box(1.52, 0.03, 0.03, 1.335, 2.33, Z0 + 0.08, 'steel')
  for (const x of [0.62, 2.05]) living.box(0.03, 0.03, 0.08, x, 2.33, Z0 + 0.04, 'steel')

  living.cyl(1.72, 0.2, -3.2, 0.2, 0.15, 0.4, 'paper', { n: 14 })
  blob(living, 1.72, 0.72, -3.2, 0.25)
  blob(living, 1.58, 0.96, -3.14, 0.19)
  blob(living, 1.86, 1.02, -3.26, 0.17)
  blob(living, 1.73, 1.24, -3.18, 0.15)

  living.cyl(1.6, 0.22, 2.6, 0.22, 0.17, 0.44, 'paper', { n: 14 })
  blob(living, 1.6, 0.78, 2.6, 0.28)
  blob(living, 1.45, 1.05, 2.66, 0.2)
  blob(living, 1.74, 1.1, 2.55, 0.18)
  add('living', living)

  const strings = new Sketch()
  {
    const pts = []
    const xa = -3.2
    const xb = 0.45
    for (let i = 0; i <= 30; i += 1) {
      const t = i / 30
      const sag = Math.sin(t * Math.PI * 2) ** 2 * 0.14
      pts.push([xa + (xb - xa) * t, 2.55 - sag, Z0 + 0.03])
    }
    for (let i = 0; i < pts.length - 1; i += 1) strings.line(...pts[i], ...pts[i + 1], true)
    for (let i = 2; i < pts.length - 1; i += 3) {
      const [x, y, z] = pts[i]
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.03, 10, 10), new THREE.MeshBasicMaterial({ color: 0xffd99a }))
      bulb.position.set(x, y - 0.045, z + 0.02)
      root.add(bulb)
      bulbs.push(bulb)
    }
  }
  add('living', strings)

  const tvS = new Sketch()
  tvS.box(0.5, 0.3, 0.012, TV.x, TV.y, Z0 + 0.006, 'dark', { lines: false })
  tvS.box(TV.w + 0.06, TV.h + 0.06, 0.04, TV.x, TV.y, Z0 + 0.032, 'dark')
  tvS.rectZ(TV.x, TV.y, TV.z + 0.002, TV.w, TV.h)
  tvS.box(0.03, 0.012, 0.01, TV.x + TV.w / 2 - 0.04, TV.y - TV.h / 2 - 0.018, TV.z, 'warm', { lines: false })
  add('tv', tvS)

  const tvCanvas = document.createElement('canvas')
  tvCanvas.width = 1024
  tvCanvas.height = 576
  drawTvScreen(tvCanvas)
  const tvTexture = new THREE.CanvasTexture(tvCanvas)
  tvTexture.colorSpace = THREE.SRGBColorSpace
  tvTexture.anisotropy = 4
  const tvMaterial = new THREE.MeshBasicMaterial({ map: tvTexture, color: 0xffffff, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 })
  const tvScreen = new THREE.Mesh(new THREE.PlaneGeometry(TV.w, TV.h), tvMaterial)
  tvScreen.position.set(TV.x, TV.y, TV.z)
  root.add(tvScreen)
  const logo = new Image()
  logo.onload = () => {
    const sheet = document.createElement('canvas')
    sheet.width = 2396
    sheet.height = 694
    sheet.getContext('2d').drawImage(logo, 0, 0, sheet.width, sheet.height)
    drawTvScreen(tvCanvas, sheet)
    tvTexture.needsUpdate = true
  }
  logo.src = '/media/logo-light.svg'
  const tvCorners = [
    new THREE.Vector3(TV.x - TV.w / 2, TV.y + TV.h / 2, TV.z),
    new THREE.Vector3(TV.x + TV.w / 2, TV.y + TV.h / 2, TV.z),
    new THREE.Vector3(TV.x + TV.w / 2, TV.y - TV.h / 2, TV.z),
    new THREE.Vector3(TV.x - TV.w / 2, TV.y - TV.h / 2, TV.z),
  ]

  /* kitchen */

  const kitchen = new Sketch()
  kitchen.box(0.66, 2.0, 0.64, 2.62, 1.0, -3.6, 'steel')
  kitchen.line(2.29, 1.32, -3.275, 2.95, 1.32, -3.275)
  kitchen.box(0.03, 0.4, 0.04, 2.88, 1.6, -3.26, 'dark', { lines: false })
  kitchen.box(0.03, 0.34, 0.04, 2.88, 1.05, -3.26, 'dark', { lines: false })
  const kx0 = 2.97
  const mods = 6
  const mw = 0.59
  const kx1 = kx0 + mods * mw
  for (let row = 0; row < 4; row += 1) {
    const y = 0.92 + row * 0.15
    kitchen.line(kx0, y, Z0 + 0.003, kx1, y, Z0 + 0.003, true)
    for (let x = kx0 + (row % 2 ? 0.15 : 0.3); x < kx1; x += 0.3) kitchen.line(x, y, Z0 + 0.003, x, y + 0.15, Z0 + 0.003, true)
  }
  kitchen.box(mods * mw, 0.08, 0.55, kx0 + (mods * mw) / 2, 0.04, -3.66, 'dark', { lines: false })
  kitchen.box(mods * mw + 0.04, 0.04, 0.64, kx0 + (mods * mw) / 2, 0.88, -3.68, 'paper')
  {
    const cabX = kx0 + (mods * mw) / 2
    const cabW = mods * mw
    const cabZ = -3.62
    const cabD = 0.6
    const wall = 0.03
    const yb = 0.1
    const yt = 0.86
    const midY = (yb + yt) / 2
    kitchen.box(cabW, yt - yb, wall, cabX, midY, cabZ - cabD / 2 + wall / 2, 'paper')
    kitchen.box(wall, yt - yb, cabD, kx0 + wall / 2, midY, cabZ, 'paper')
    kitchen.box(wall, yt - yb, cabD, kx1 - wall / 2, midY, cabZ, 'paper')
    kitchen.box(cabW, wall, cabD, cabX, yb + wall / 2, cabZ, 'paper')
    for (let m = 1; m < mods; m += 1) kitchen.box(wall, yt - yb - wall, cabD - wall, kx0 + m * mw, midY + wall / 2, cabZ + wall / 2, 'paper')
    const rails = [0.86, 0.68, 0.42, 0.16]
    for (let m = 0; m < mods; m += 1) {
      if (m === 4) continue
      const x = kx0 + mw / 2 + m * mw
      for (const ry of rails) kitchen.box(mw - wall, 0.022, cabD - wall, x, ry, cabZ + wall / 2, 'paper')
    }
  }
  const openMods = new Set(['2-0', '3-1'])
  for (let m = 0; m < mods; m += 1) {
    const x = kx0 + mw / 2 + m * mw
    if (m === 4) {
      kitchen.box(mw - 0.06, 0.14, 0.02, x, 0.77, -3.3, 'hex')
      kitchen.box(mw - 0.06, 0.46, 0.02, x, 0.42, -3.3, 'steel')
      kitchen.box(mw - 0.16, 0.24, 0.012, x, 0.4, -3.286, 'dark')
      kitchen.box(mw - 0.14, 0.02, 0.02, x, 0.61, -3.28, 'steel', { lines: false })
      continue
    }
    const heights = [0.18, 0.26, 0.26]
    let y = 0.86
    heights.forEach((h, d) => {
      y -= h
      if (!openMods.has(`${m}-${d}`)) {
        kitchen.box(mw - 0.08, h - 0.05, 0.02, x, y + h / 2, -3.3, 'hex')
        kitchen.box(0.14, 0.012, 0.018, x, y + h * 0.72, -3.286, 'dark', { lines: false })
      }
    })
  }
  const sinkX = kx0 + mw * 2.5
  kitchen.box(0.5, 0.006, 0.4, sinkX, 0.903, -3.62, 'steel', { lines: false })
  kitchen.rectY(sinkX, 0.904, -3.62, 0.5, 0.4)
  kitchen.rectY(sinkX, 0.905, -3.62, 0.42, 0.32, true)
  kitchen.cyl(sinkX, 1.02, -3.88, 0.015, 0.015, 0.24, 'steel', { n: 8 })
  kitchen.line(sinkX, 1.14, -3.88, sinkX, 1.14, -3.72)
  kitchen.line(sinkX, 1.14, -3.72, sinkX, 1.08, -3.72)
  const hobX = kx0 + mw * 4.5
  kitchen.box(0.56, 0.008, 0.46, hobX, 0.904, -3.62, 'dark', { lines: false })
  for (const [dx, dz] of [[-0.13, -0.1], [0.13, -0.1], [-0.13, 0.1], [0.13, 0.1]]) kitchen.ringY(hobX + dx, 0.91, -3.62 + dz, 0.075, 14)
  kitchen.cyl(hobX + 0.13, 0.97, -3.52, 0.1, 0.1, 0.11, 'steel', { n: 14 })
  kitchen.hull([
    [hobX - 0.32, 1.62, Z0], [hobX + 0.32, 1.62, Z0], [hobX - 0.32, 1.62, Z0 + 0.5], [hobX + 0.32, 1.62, Z0 + 0.5],
    [hobX - 0.12, 1.95, Z0], [hobX + 0.12, 1.95, Z0], [hobX - 0.12, 1.95, Z0 + 0.2], [hobX + 0.12, 1.95, Z0 + 0.2],
  ], 'steel')
  kitchen.box(0.22, 0.6, 0.16, hobX, 2.25, Z0 + 0.08, 'steel')
  kitchen.box(1.8, 0.62, 0.35, kx0 + 1.05, 1.92, Z0 + 0.175, 'paper')
  for (let i = 1; i < 4; i += 1) kitchen.line(kx0 + 0.15 + i * 0.45, 1.61, Z0 + 0.352, kx0 + 0.15 + i * 0.45, 2.23, Z0 + 0.352)
  for (let i = 0; i < 4; i += 1) kitchen.box(0.014, 0.12, 0.02, kx0 + 0.15 + i * 0.45 + 0.38, 1.72, Z0 + 0.36, 'dark', { lines: false })
  kitchen.box(0.45, 0.03, 0.25, 6.25, 1.6, Z0 + 0.125, 'paper')
  for (const x of [6.07, 6.43]) kitchen.box(0.02, 0.12, 0.02, x, 1.53, Z0 + 0.01, 'steel')
  for (const [x, h] of [[6.1, 0.16], [6.22, 0.12], [6.36, 0.18]]) kitchen.cyl(x, 1.615 + h / 2, Z0 + 0.12, 0.045, 0.045, h, 'glass', { n: 10 })
  kitchen.box(1.1, 0.02, 0.02, kx0 + 0.9, 1.28, Z0 + 0.012, 'steel')
  for (let i = 0; i < 5; i += 1) {
    const x = kx0 + 0.45 + i * 0.22
    kitchen.box(0.02, 0.04, 0.03, x, 1.28, Z0 + 0.035, 'hexDeep')
    kitchen.line(x, 1.26, Z0 + 0.045, x, 1.08 + (i % 2) * 0.04, Z0 + 0.045)
    if (i % 2 === 0) kitchen.ringZ(x, 1.04, Z0 + 0.045, 0.04, 10)
    else kitchen.rectZ(x, 1.1, Z0 + 0.045, 0.05, 0.06)
  }
  kitchen.cyl(3.3, 0.99, -3.7, 0.08, 0.09, 0.18, 'steel', { n: 12 })
  kitchen.box(0.35, 0.02, 0.25, 4.95, 0.91, -3.62, 'paper', { yaw: 0.15 })
  kitchen.cyl(6.3, 0.98, -3.7, 0.08, 0.06, 0.16, 'paper', { n: 10 })
  blob(kitchen, 6.3, 1.12, -3.7, 0.1)
  kitchen.cyl(4.6, 0.74, -1.45, 0.45, 0.45, 0.04, 'paper', { n: 26 })
  kitchen.cyl(4.6, 0.37, -1.45, 0.04, 0.04, 0.7, 'steel', { n: 8 })
  kitchen.cyl(4.6, 0.012, -1.45, 0.22, 0.22, 0.02, 'steel', { n: 16 })
  kitchen.cyl(4.6, 0.79, -1.45, 0.14, 0.09, 0.06, 'paper', { n: 14 })
  blob(kitchen, 4.56, 0.85, -1.47, 0.05, 'warm')
  blob(kitchen, 4.65, 0.85, -1.42, 0.05, 'warm')
  kitchen.cyl(4.4, 0.765, -1.25, 0.08, 0.08, 0.01, 'paper', { n: 14 })
  for (const [x, z, yaw] of [[3.95, -1.4, Math.PI / 2], [5.25, -1.5, -Math.PI / 2]]) {
    kitchen.box(0.42, 0.04, 0.42, x, 0.46, z, 'hex', { yaw })
    const P = placer(x, z, yaw)
    const [bx, bz] = P(0, -0.2)
    kitchen.box(0.42, 0.44, 0.04, bx, 0.7, bz, 'hex', { yaw })
    for (const [lx, lz] of [[-0.18, -0.18], [0.18, -0.18], [-0.18, 0.18], [0.18, 0.18]]) {
      const [x2, z2] = P(lx, lz)
      kitchen.box(0.03, 0.44, 0.03, x2, 0.22, z2, 'steel', { lines: false })
    }
  }
  add('kitchen', kitchen)
  for (const [m, d, h, y0, open] of [[2, 0, 0.18, 0.68, 0.36], [3, 1, 0.26, 0.42, 0.42]]) {
    const s = new Sketch()
    const trayH = h - 0.04
    drawerTray(s, mw - 0.04, trayH, 0.5, 'hex')
    const bed = -trayH / 2 + 0.034
    s.box(mw - 0.14, 0.016, 0.4, 0, bed - 0.008, 0, 'foam', { lines: false })
    if (d === 0) {
      for (let i = 0; i < 4; i += 1) s.box(0.018, 0.01, 0.2, -0.16 + i * 0.055, bed + 0.005, 0.02, 'steel', { lines: false })
    } else {
      const r = 0.072
      for (let i = 0; i < 4; i += 1) {
        const z = -0.14 + i * 0.075
        s.cyl(0.02, bed + r, z, r, r * 0.86, 0.04, i % 2 ? 'paper' : 'hex', { axis: 'z', n: 24 })
        s.ringZ(0.02, bed + r, z + 0.022, r * 1.08, 18, true)
      }
    }
    const x = kx0 + mw / 2 + m * mw
    const face = 0.278
    const frontZ = -3.3
    mover('kitchen', s, [x, y0 + h / 2, frontZ - face], (p, k) => { p.position.z = frontZ - face + k * open * 0.75 }, ['kitchen'])
  }

  /* kids room */

  const kids = new Sketch()
  const ux = 3.5
  const uw = 1.48
  const uh = 1.1
  {
    const za = -0.12
    const zb = 0.24
    const zc = (za + zb) / 2
    kids.box(uw, uh, 0.02, ux, uh / 2, za + 0.01, 'paper')
    for (let i = 0; i <= 4; i += 1) kids.box(0.025, uh, zb - za, ux - uw / 2 + i * (uw / 4), uh / 2, zc, 'paper')
    for (let j = 0; j <= 3; j += 1) kids.box(uw, 0.025, zb - za, ux, 0.0125 + j * ((uh - 0.025) / 3), zc, 'paper')
    const bins = { '0-0': 'hex', '1-3': 'hex', '0-3': 'rug' }
    for (let r = 0; r < 3; r += 1) {
      for (let c = 0; c < 4; c += 1) {
        const x = ux - uw / 2 + uw / 8 + c * (uw / 4)
        const base = 0.025 + r * ((uh - 0.025) / 3)
        const key = `${r}-${c}`
        if (['1-1', '0-2', '2-0'].includes(key)) continue
        if (bins[key]) {
          kids.box(0.32, 0.3, 0.32, x, base + 0.162, zc + 0.04, bins[key])
          kids.rectZ(x, base + 0.242, zc + 0.202, 0.1, 0.035)
        } else if (key === '2-1') {
          for (let b = 0; b < 4; b += 1) kids.box(0.04, 0.22 + (b % 2) * 0.03, 0.22, x - 0.1 + b * 0.055, base + 0.124 + (b % 2) * 0.015, zc + 0.02, b % 2 ? 'hex' : 'paper')
        } else if (key === '2-3') {
          blob(kids, x, base + 0.14, zc + 0.04, 0.11, 'warm')
        } else {
          kids.box(0.12, 0.12, 0.12, x - 0.06, base + 0.072, zc + 0.04, 'hexDeep')
          kids.box(0.12, 0.12, 0.12, x + 0.08, base + 0.072, zc + 0.04, 'paper')
        }
      }
    }
  }
  kids.box(0.94, 0.16, 1.94, 6.0, 0.44, 1.35, 'paper')
  kids.box(0.98, 0.06, 1.25, 6.0, 0.55, 1.72, 'hex')
  kids.box(0.6, 0.12, 0.34, 6.0, 0.58, 0.58, 'paper', { pitch: 0.15 })
  kids.box(1.0, 0.8, 0.06, 6.0, 0.48, 0.32, 'paper')
  for (const x of [5.8, 6.0, 6.2]) kids.hexZ(x, 0.62, 0.352, 0.08, true)
  blob(kids, 6.1, 0.66, 0.85, 0.11, 'warm')
  blob(kids, 6.1, 0.82, 0.85, 0.08, 'warm')
  kids.rectX(5.494, 0.17, 0.95, 0.74, 0.2, true)
  kids.rectX(5.494, 0.17, 1.85, 0.74, 0.2, true)
  frameX(kids, X1, 1.55, 0.95, 0.4, 0.5, 1)
  frameX(kids, X1, 1.62, 1.55, 0.34, 0.36, 1)
  kids.cyl(3.9, 0.012, 1.75, 0.85, 0.85, 0.014, 'rug', { n: 36 })
  kids.ringY(3.9, 0.022, 1.75, 0.7, 32, true)
  kids.ringY(3.9, 0.022, 1.75, 0.5, 28, true)
  for (const [x, y, z, m] of [[3.55, 0.07, 1.55, 'hex'], [3.66, 0.07, 1.55, 'paper'], [3.6, 0.17, 1.55, 'hexDeep'], [3.6, 0.27, 1.55, 'warm']]) kids.box(0.1, 0.1, 0.1, x, y, z, m)
  kids.box(0.34, 0.1, 0.18, 4.2, 0.1, 1.95, 'hexDeep', { yaw: 0.4 })
  kids.box(0.18, 0.08, 0.15, 4.18, 0.19, 1.95, 'paper', { yaw: 0.4 })
  {
    const P = placer(4.2, 1.95, 0.4)
    for (const [lx, lz] of [[-0.12, -0.1], [0.12, -0.1], [-0.12, 0.1], [0.12, 0.1]]) {
      const [x, z] = P(lx, lz)
      kids.cyl(x, 0.045, z, 0.045, 0.045, 0.03, 'dark', { axis: 'z', n: 10, lines: false })
    }
  }
  {
    const tx = 4.05
    const tz = 3.05
    const r = 0.45
    const apex = [tx, 1.35, tz]
    const base = [0, 1, 2, 3].map((i) => {
      const a = Math.PI / 4 + (i * Math.PI) / 2
      return [tx + Math.cos(a) * r, 0.02, tz + Math.sin(a) * r]
    })
    kids.hull([apex, ...base], 'rug')
    for (const [bx, , bz] of base) kids.line(bx + (bx - tx) * 0.12, 0, bz + (bz - tz) * 0.12, tx - (bx - tx) * 0.12, 1.5, tz - (bz - tz) * 0.12)
    kids.line(tx - 0.12, 0.03, tz - r * 0.72, tx, 0.7, tz - r * 0.38, true)
  }
  const dx = 2.28 + 0.275
  {
    const faceX = 5.52
    const backX = 6.46
    const z0 = 0.4
    const z1 = 2.3
    const yb = 0.08
    const yt = 0.34
    const wall = 0.04
    const midX = (faceX + backX) / 2
    const midY = (yb + yt) / 2
    const depth = backX - faceX
    kids.box(depth, yt - yb, wall, midX, midY, z0 + wall / 2, 'paper')
    kids.box(depth, yt - yb, wall, midX, midY, z1 - wall / 2, 'paper')
    kids.box(wall, yt - yb, z1 - z0, backX - wall / 2, midY, (z0 + z1) / 2, 'paper')
    kids.box(depth, wall, z1 - z0, midX, yt - wall / 2, (z0 + z1) / 2, 'paper')
    kids.box(depth, wall, z1 - z0, midX, yb + wall / 2, (z0 + z1) / 2, 'paper')
    kids.box(wall, yt - yb - wall * 2, 0.08, faceX + wall / 2, midY, 1.4, 'paper')
    kids.box(wall, yt - yb, 0.16, faceX + wall / 2, midY, z0 + 0.1, 'paper')
    kids.box(wall, yt - yb, 0.16, faceX + wall / 2, midY, z1 - 0.1, 'paper')
  }
  kids.box(0.55, 0.03, 1.0, dx, 0.7, 2.75, 'paper')
  for (const [ox, oz] of [[-0.24, -0.46], [0.24, -0.46]]) kids.box(0.03, 0.685, 0.03, dx + ox, 0.3425, 2.75 + oz, 'steel')
  kids.box(0.48, 0.66, 0.36, dx, 0.355, 3.05, 'hex')
  for (const y of [0.25, 0.47]) kids.line(dx + 0.241, y, 2.87, dx + 0.241, y, 3.23)
  kids.cyl(2.42, 0.725, 2.4, 0.06, 0.06, 0.02, 'steel', { n: 10 })
  kids.line(2.42, 0.735, 2.4, 2.45, 1.02, 2.46)
  kids.line(2.45, 1.02, 2.46, 2.62, 1.0, 2.5)
  kids.cyl(2.64, 0.96, 2.5, 0.04, 0.08, 0.08, 'warm', { n: 10 })
  kids.box(0.22, 0.03, 0.16, 2.6, 0.73, 2.85, 'hexDeep', { yaw: 0.2 })
  kids.box(0.2, 0.025, 0.15, 2.6, 0.757, 2.85, 'paper', { yaw: 0.05 })
  {
    const chx = 3.05
    const chz = 2.6
    kids.box(0.4, 0.04, 0.4, chx, 0.42, chz, 'rug')
    kids.box(0.04, 0.4, 0.4, chx + 0.18, 0.66, chz, 'rug')
    for (const [ox, oz] of [[-0.17, -0.17], [0.17, -0.17], [-0.17, 0.17], [0.17, 0.17]]) kids.box(0.03, 0.4, 0.03, chx + ox, 0.2, chz + oz, 'steel', { lines: false })
  }
  add('kids', kids)
  for (const [r, c, m] of [[1, 1, 'rug'], [0, 2, 'hexDeep'], [2, 0, 'hexDeep']]) {
    const s = new Sketch()
    s.box(0.32, 0.3, 0.32, 0, 0, 0, m)
    s.rectZ(0, 0.08, 0.162, 0.1, 0.035)
    const x = ux - uw / 2 + uw / 8 + c * (uw / 4)
    const y = 0.025 + r * ((uh - 0.025) / 3) + 0.15
    const z = 0.07
    mover('kids', s, [x, y, z], (p, k) => { p.position.z = z + k * (0.22 + r * 0.04) }, ['kids'])
  }
  for (const [z, open] of [[0.95, 0.32], [1.85, 0.26]]) {
    const s = new Sketch()
    const dw = 0.66
    const dh = 0.18
    const dd = 0.72
    drawerTray(s, dw, dh, dd, 'hex', 'x')
    const bed = -dh / 2 + 0.034
    s.box(dd - 0.1, 0.016, dw - 0.1, 0, bed - 0.008, 0, 'foam', { lines: false })
    s.box(0.28, 0.08, 0.22, -0.06, bed + 0.04, -0.1, 'warm')
    s.box(0.14, 0.1, 0.14, 0.12, bed + 0.05, 0.12, 'hexDeep')
    const face = dd / 2 + 0.028
    const frontX = 5.52
    mover('kids', s, [frontX + face, 0.21, z], (p, k) => { p.position.x = frontX + face - k * open }, ['kids'], Math.PI)
  }

  /* road: gate ramp, lane along the fence, track to the clearing */
  {
    const s = new Sketch()
    const y1 = ROAD_Y
    const y0 = ROAD_Y - 0.026
    s.hull([
      [-9.4, -0.25, 10.2], [-3.6, -0.25, 10.2], [-9.4, y0, 10.2], [-3.6, y0, 10.2],
      [-9.4, y1, 11.8], [-3.6, y1, 11.8], [-9.4, y0, 11.8], [-3.6, y0, 11.8],
    ], 'concrete')
    const pts = []
    for (let x = -27; x < HITCH_X; x += 1.4) pts.push([x, ROAD_Z, 1, 0])
    const pt = new THREE.Vector3()
    const tan = new THREE.Vector3()
    const onPad = (x, z) => {
      const dx = x - caravanEnd.x
      const dz = z - caravanEnd.z
      const c = Math.cos(caravanEnd.yaw)
      const sn = Math.sin(caravanEnd.yaw)
      const lx = dx * c - dz * sn
      const lz = dx * sn + dz * c
      return ((lx - 1.4) / 5.2) ** 2 + ((lz - 2.4) / 6.8) ** 2 < 0.92
    }
    for (let i = 0; i <= 150; i += 1) {
      towRoad.getPointAt(i / 150, pt)
      if (onPad(pt.x, pt.z)) break
      towRoad.getTangentAt(i / 150, tan)
      pts.push([pt.x, pt.z, tan.x, tan.z])
    }
    const hw = 1.7
    for (let i = 0; i < pts.length - 1; i += 1) {
      const [ax, az, atx, atz] = pts[i]
      const [bx, bz, btx, btz] = pts[i + 1]
      const al = [ax - atz * hw, az + atx * hw]
      const ar = [ax + atz * hw, az - atx * hw]
      const bl = [bx - btz * hw, bz + btx * hw]
      const br = [bx + btz * hw, bz - btx * hw]
      s.hull([al, ar, bl, br].flatMap(([x, z]) => [[x, y1, z], [x, y0, z]]), 'concrete', { lines: false })
      s.line(al[0], y1 + 0.004, al[1], bl[0], y1 + 0.004, bl[1], true)
      s.line(ar[0], y1 + 0.004, ar[1], br[0], y1 + 0.004, br[1], true)
      if (i % 2 === 0) s.line(ax, y1 + 0.004, az, (ax + bx) / 2, y1 + 0.004, (az + bz) / 2, true)
    }

    const pad = []
    const rim = 40
    for (let i = 0; i < rim; i += 1) {
      const a = (i / rim) * Math.PI * 2
      const r = 1 + Math.sin(i * 0.9) * 0.025
      const [x, , z] = toWorld(caravanEnd, 1.4 + Math.cos(a) * 5.2 * r, 0, 2.4 + Math.sin(a) * 6.8 * r)
      pad.push([x, y1 + 0.006, z], [x, y0, z])
    }
    s.hull(pad, 'lawn', { lines: false })
    for (let i = 0; i < rim; i += 1) {
      if (i % 4 === 3) continue
      const a = pad[i * 2]
      const b = pad[((i + 1) % rim) * 2]
      s.line(a[0], y1 + 0.01, a[2], b[0], y1 + 0.01, b[2], true)
    }

    const rocks = [[-3.2, 4.8, 0.22], [-2.6, 5.4, 0.14], [5.8, -2.6, 0.26], [6.3, -2.1, 0.16], [6.0, 6.4, 0.2], [-3.4, -1.8, 0.18]]
    for (const [lx, lz, r] of rocks) {
      const [x, , z] = toWorld(caravanEnd, lx, 0, lz)
      puff(s, x, y1 + r * 0.4, z, r, 'concrete')
    }
    for (let i = 0; i < 26; i += 1) {
      const lx = -3.6 + ((i * 37) % 100) / 100 * 10.4
      const lz = -2.8 + ((i * 61) % 100) / 100 * 10.6
      if (lx > -1.4 && lx < 5.6 && lz > -1 && lz < 6.2) continue
      const [x, , z] = toWorld(caravanEnd, lx, 0, lz)
      for (const d of [-0.05, 0, 0.05]) s.line(x, y1, z, x + d, y1 + 0.16 + Math.abs(d), z + d * 0.6, true)
    }
    add('road', s)
  }
  for (const [kind, lx, lz, h, r] of [
    ['spruce', -4.6, 0.2, 3.6, 0.9], ['pine', -3.8, 2.9, 3.1, 0.8], ['birch', -4.2, 5.2, 2.8, 0.55],
    ['spruce', -4.9, 7.6, 3.9, 0.95], ['pine', -3.4, -2.6, 2.9, 0.75], ['poplar', -2.8, -4.4, 3.2, 0.42],
    ['spruce', 2.6, 10.6, 3.2, 0.8], ['birch', -2.2, 9.4, 2.6, 0.5], ['pine', -5.6, 3.8, 3.4, 0.85],
  ]) {
    const [x, , z] = toWorld(caravanEnd, lx, 0, lz)
    prop(trees[kind](h, r, x * 2.3 + z * 5.1 + 40), [x, ROAD_Y, z], sway(x + z * 0.4, 0.9))
  }

  /* caravan: coupling head at the origin, body trails along local +Z, entrance on +X */
  const van = { wheels: [], steadies: [], windows: [], drawers: [], legs: [], lights: [] }
  {
    const hw = 1.05
    const yb = 0.44
    const yt = 2.3
    const zf = 1.25
    const zr = 5.35
    const s = new Sketch()

    for (const x of [-0.72, 0.72]) s.box(0.08, 0.12, zr - zf, x, 0.36, (zf + zr) / 2, 'steel')
    for (const z of [zf + 0.1, AXLE, zr - 0.15]) s.box(1.52, 0.08, 0.08, 0, 0.36, z, 'steel')
    for (const side of [-1, 1]) {
      limb(s, [side * 0.07, 0.46, 0.18], [side * 0.72, 0.38, zf + 0.1], 0.042, 0.042, 'steel')
      s.line(side * 0.07, 0.5, 0.18, side * 0.72, 0.42, zf + 0.1)
      s.line(side * 0.07, 0.42, 0.18, side * 0.72, 0.34, zf + 0.1)
    }
    s.box(0.13, 0.09, 0.36, 0, 0.47, 0.22, 'steel')
    s.box(0.17, 0.12, 0.22, 0, 0.54, 0.0, 'dark')
    s.box(0.04, 0.04, 0.32, 0, 0.63, 0.14, 'steel', { pitch: -0.3 })
    s.line(0.05, 0.5, 0.02, 0.2, 0.42, -0.12, true)

    s.box(0.84, 0.42, 0.42, 0, 0.62, 0.95, 'hex')
    s.box(0.88, 0.04, 0.46, 0, 0.85, 0.95, 'paper')
    s.hexZ(0, 0.63, 0.735, 0.08)
    s.line(-0.3, 0.5, 0.735, 0.3, 0.5, 0.735, true)

    s.hull([
      [-hw, yb, zf + 0.2], [hw, yb, zf + 0.2],
      [-hw, 0.8, zf], [hw, 0.8, zf],
      [-hw, 1.15, zf], [hw, 1.15, zf],
      [-hw, yt - 0.1, zf + 0.5], [hw, yt - 0.1, zf + 0.5],
      [-hw + 0.08, yt, zf + 0.72], [hw - 0.08, yt, zf + 0.72],
      [-hw + 0.08, yt, zr - 0.2], [hw - 0.08, yt, zr - 0.2],
      [-hw, yt - 0.14, zr], [hw, yt - 0.14, zr],
      [-hw, yb, zr], [hw, yb, zr],
    ], 'paper')

    for (const side of [-1, 1]) {
      const x = side * (hw + 0.006)
      const runs = side > 0 ? [[zf + 0.3, 3.88], [4.62, zr - 0.02]] : [[zf + 0.3, zr - 0.02]]
      for (const [a, b] of runs) {
        s.box(0.01, 0.07, b - a, x, 1.2, (a + b) / 2, 'hexDeep', { lines: false })
        s.box(0.01, 0.025, b - a, x, 1.08, (a + b) / 2, 'hex', { lines: false })
      }
      s.line(x, 0.62, zf + 0.14, x, 0.62, zr, true)

      const arch = []
      for (let i = 0; i <= 12; i += 1) {
        const a = (i / 12) * Math.PI
        arch.push([yb - 0.02 + Math.sin(a) * 0.3, AXLE + Math.cos(a) * 0.48])
      }
      s.hull(arch.flatMap(([y, z]) => [[side * (hw + 0.002), y, z], [side * (hw + 0.009), y, z]]), 'dark', { lines: false })
      for (let i = 0; i < arch.length - 1; i += 1) s.line(side * (hw + 0.012), arch[i][0], arch[i][1], side * (hw + 0.012), arch[i + 1][0], arch[i + 1][1])
      s.box(0.02, 0.22, 0.14, side * 0.97, 0.2, AXLE + 0.62, 'dark', { lines: false })
    }

    const glass = (x, y, z, w, h, side) => {
      s.box(0.02, h + 0.08, w + 0.08, x, y, z, 'steel', { fine: true })
      s.box(0.024, h, w, x + side * 0.02, y, z, 'glass')
    }
    const hinged = (y, z, w, h, side) => {
      s.box(0.02, h + 0.08, w + 0.08, side * (hw + 0.01), y, z, 'steel', { fine: true })
      const pivot = new THREE.Group()
      pivot.position.set(side * (hw + 0.032), y + h / 2, z)
      caravan.add(pivot)
      const p = new Sketch()
      p.box(0.024, h, w, 0, -h / 2, 0, 'glass')
      p.line(0, -h, -w / 2 + 0.05, 0, -h, w / 2 - 0.05, true)
      add('caravan', p, pivot)
      van.windows.push({ pivot, side })
    }
    hinged(1.62, 2.02, 0.7, 0.5, 1)
    hinged(1.6, 3.2, 0.96, 0.56, 1)
    glass(hw + 0.01, 1.74, 4.98, 0.36, 0.36, 1)
    hinged(1.6, 2.32, 1.1, 0.56, -1)
    hinged(1.62, 3.98, 0.78, 0.5, -1)

    const slant = Math.atan2(0.5, yt - 0.1 - 1.15)
    s.box(1.56, 0.5, 0.03, 0, 1.68, zf + 0.24, 'glass', { pitch: slant })
    s.box(1.66, 0.6, 0.012, 0, 1.68, zf + 0.236, 'steel', { pitch: slant, fine: true })
    s.hexZ(0, 0.98, zf - 0.008, 0.11)
    for (const x of [-0.86, 0.86]) s.box(0.16, 0.06, 0.03, x, 1.0, zf - 0.006, 'warm')
    for (const x of [-hw - 0.006, hw + 0.006]) s.box(0.012, 0.05, 0.12, x, 2.02, zr - 0.12, 'apple', { lines: false })

    s.box(1.1, 0.42, 0.024, 0, 1.68, zr + 0.012, 'glass')
    s.rectZ(0, 1.68, zr + 0.026, 1.18, 0.5)
    for (const x of [-0.84, 0.84]) {
      s.box(0.18, 0.36, 0.03, x, 0.8, zr + 0.015, 'apple')
      s.box(0.18, 0.08, 0.032, x, 0.66, zr + 0.016, 'warm', { lines: false })
    }
    s.box(0.5, 0.12, 0.02, 0, 0.64, zr + 0.012, 'paper')
    s.box(2.0, 0.08, 0.1, 0, 0.42, zr + 0.05, 'steel')
    s.box(0.04, 0.6, 0.04, -0.62, 1.0, zr + 0.06, 'steel')
    s.box(0.04, 0.6, 0.04, 0.62, 1.0, zr + 0.06, 'steel')
    s.box(1.4, 0.04, 0.2, 0, 0.72, zr + 0.16, 'steel')
    {
      const z = zr + 0.24
      const wy = 1.02
      for (const x of [-0.5, 0.5]) {
        s.ringZ(x, wy, z, 0.28, 18)
        s.ringZ(x, wy, z, 0.04, 6, true)
      }
      s.line(-0.5, wy, z, -0.16, wy + 0.4, z)
      s.line(-0.5, wy, z, -0.02, wy, z)
      s.line(-0.02, wy, z, -0.16, wy + 0.4, z)
      s.line(-0.16, wy + 0.4, z, 0.3, wy + 0.4, z)
      s.line(-0.02, wy, z, 0.3, wy + 0.4, z)
      s.line(0.3, wy + 0.4, z, 0.5, wy, z)
      s.line(0.3, wy + 0.4, z, 0.26, wy + 0.52, z)
      s.line(0.18, wy + 0.52, z, 0.36, wy + 0.52, z)
      s.box(0.18, 0.03, 0.05, -0.18, wy + 0.44, z, 'dark', { lines: false })
    }

    s.box(0.8, 0.06, 0.8, 0, yt + 0.03, 2.65, 'steel')
    s.box(0.7, 0.24, 0.62, 0, yt + 0.12, 3.75, 'paper')
    for (let i = 0; i < 4; i += 1) s.line(-0.3, yt + 0.245, 3.52 + i * 0.15, 0.3, yt + 0.245, 3.52 + i * 0.15, true)
    s.box(1.25, 0.04, 0.72, 0.1, yt + 0.05, 4.65, 'hexDeep')
    for (let i = 1; i < 5; i += 1) s.line(0.1 - 0.625 + i * 0.25, yt + 0.072, 4.29, 0.1 - 0.625 + i * 0.25, yt + 0.072, 5.01, true)
    s.line(-0.525, yt + 0.072, 4.65, 0.725, yt + 0.072, 4.65, true)
    s.cyl(-0.68, yt + 0.05, 3.2, 0.06, 0.16, 0.1, 'paper', { n: 12 })

    s.rectX(hw + 0.008, 1.3, 4.25, 0.66, 1.62)
    s.box(0.01, 1.56, 0.6, hw + 0.004, 1.3, 4.25, 'warm', { lines: false })
    s.box(0.012, 0.5, 0.8, hw + 0.004, 0.79, 1.95, 'dark', { lines: false })
    s.box(0.12, 0.12, 3.1, hw + 0.06, yt - 0.14, 3.4, 'steel')

    add('caravan', s, caravan)

    for (const side of [-1, 1]) {
      const pivot = new THREE.Group()
      pivot.position.set(side * 0.97, 0.34, AXLE)
      caravan.add(pivot)
      const w = new Sketch()
      w.cyl(0, 0, 0, 0.34, 0.34, 0.2, 'dark', { axis: 'x', n: 20 })
      const fx = side * 0.102
      w.ringX(fx, 0, 0, 0.21, 14)
      w.ringX(fx, 0, 0, 0.07, 8)
      for (let i = 0; i < 5; i += 1) {
        const a = (i / 5) * Math.PI * 2
        w.line(fx, Math.sin(a) * 0.07, Math.cos(a) * 0.07, fx, Math.sin(a) * 0.21, Math.cos(a) * 0.21)
      }
      add('caravan', w, pivot)
      van.wheels.push(pivot)
    }

    for (const [x, z, front] of [[-0.82, zf + 0.42, true], [0.82, zf + 0.42, true], [-0.82, zr - 0.22, false], [0.82, zr - 0.22, false]]) {
      const pivot = new THREE.Group()
      pivot.position.set(x, yb - 0.02, z)
      caravan.add(pivot)
      const leg = new Sketch()
      leg.box(0.05, 0.4, 0.05, 0, -0.2, 0, 'steel')
      leg.box(0.14, 0.03, 0.14, 0, -0.405, 0, 'dark')
      add('caravan', leg, pivot)
      van.steadies.push({ pivot, dir: front ? -1 : 1 })
    }

    {
      const pivot = new THREE.Group()
      pivot.position.set(0.3, 0, 0.6)
      caravan.add(pivot)
      const j = new Sketch()
      j.cyl(0, 0.5, 0, 0.035, 0.035, 0.66, 'steel', { n: 10 })
      j.box(0.1, 0.08, 0.1, 0, 0.42, 0, 'dark')
      j.cyl(0, 0.85, 0, 0.06, 0.06, 0.04, 'dark', { n: 10 })
      j.line(0, 0.87, 0, 0.12, 0.87, 0.06)
      j.box(0.06, 0.14, 0.05, 0, 0.12, 0.03, 'steel')
      j.cyl(0, 0.08, 0.05, 0.08, 0.08, 0.05, 'dark', { axis: 'x', n: 12 })
      add('caravan', j, pivot)
      van.jockey = pivot
    }

    {
      const pivot = new THREE.Group()
      pivot.position.set(hw + 0.012, 0.5, 4.56)
      caravan.add(pivot)
      const d = new Sketch()
      d.box(0.04, 1.6, 0.62, 0.02, 0.8, -0.31, 'paper')
      d.box(0.02, 0.36, 0.32, 0.045, 1.24, -0.31, 'glass')
      d.box(0.03, 0.04, 0.1, 0.05, 0.82, -0.54, 'dark', { lines: false })
      d.hexX(0.045, 0.52, -0.31, 0.07)
      d.box(0.012, 0.03, 0.56, 0.042, 0.98, -0.31, 'hexDeep', { lines: false })
      add('caravan', d, pivot)
      van.door = pivot
    }

    {
      const pivot = new THREE.Group()
      pivot.position.set(hw - 0.46, 0.3, 4.25)
      caravan.add(pivot)
      const st = new Sketch()
      st.box(0.38, 0.04, 0.56, 0.19, 0, 0, 'steel')
      for (const z of [-0.24, 0.24]) st.box(0.03, 0.18, 0.03, 0.34, -0.1, z, 'dark', { lines: false })
      for (let i = 1; i < 4; i += 1) st.line(i * 0.09, 0.022, -0.26, i * 0.09, 0.022, 0.26, true)
      add('caravan', st, pivot)
      van.step = pivot
    }

    {
      const pivot = new THREE.Group()
      pivot.position.set(hw + 0.018, 1.05, 1.95)
      caravan.add(pivot)
      const h = new Sketch()
      h.box(0.03, 0.5, 0.8, 0, -0.25, 0, 'hex')
      h.hexX(0.018, -0.25, 0, 0.08)
      h.box(0.02, 0.03, 0.16, 0.022, -0.44, 0, 'dark', { lines: false })
      add('caravan', h, pivot)
      van.hatch = pivot
    }
    ;[[0.67, 1.75], [0.67, 2.15], [0.91, 1.75], [0.91, 2.15]].forEach(([y, z], i) => {
      const s2 = new Sketch()
      drawerTray(s2, 0.36, 0.2, 0.5, i % 3 ? 'hex' : 'hexDeep', 'x')
      const bed = -0.1 + 0.03
      if (i === 0) for (const dz of [-0.08, 0.08]) s2.cyl(0, bed + 0.05, dz, 0.055, 0.045, 0.1, 'paper', { n: 12 })
      if (i === 1) s2.cyl(0, bed + 0.04, 0, 0.12, 0.12, 0.08, 'steel', { n: 14 })
      if (i === 2) s2.box(0.32, 0.08, 0.26, 0, bed + 0.04, 0, 'warm')
      if (i === 3) for (const dx of [-0.1, 0, 0.1]) s2.box(0.06, 0.12, 0.24, dx, bed + 0.06, 0, 'paper')
      const base = hw - 0.28
      const pivot = new THREE.Group()
      pivot.position.set(base, y, z)
      caravan.add(pivot)
      add('caravan', s2, pivot)
      van.drawers.push({ pivot, base, reach: 0.38 + (i % 2) * 0.06 })
    })

    {
      const hinge = new THREE.Group()
      hinge.position.set(hw + 0.1, yt - 0.18, 3.4)
      hinge.rotation.z = -0.1
      caravan.add(hinge)
      const cloth = new THREE.Group()
      hinge.add(cloth)
      const a = new Sketch()
      a.box(2.2, 0.024, 3.0, 1.1, 0, 0, 'hex')
      for (let i = 1; i < 6; i += 1) a.line(0, 0.014, -1.5 + i * 0.5, 2.2, 0.014, -1.5 + i * 0.5, true)
      a.box(0.02, 0.15, 3.0, 2.2, -0.075, 0, 'hexDeep')
      add('caravan', a, cloth)
      van.awning = { cloth, hinge: hinge.position.clone(), slope: 0.1, reach: 2.2 }
      for (const z of [-1.42, 1.42]) {
        const pivot = new THREE.Group()
        caravan.add(pivot)
        const l = new Sketch()
        l.box(0.035, 1.9, 0.035, 0, -0.95, 0, 'steel')
        l.box(0.12, 0.025, 0.12, 0, -1.9, 0, 'dark', { lines: false })
        add('caravan', l, pivot)
        van.legs.push({ pivot, z: 3.4 + z })
      }
      const bulbMat = new THREE.MeshBasicMaterial({ color: 0xffd99a })
      for (let i = 0; i < 11; i += 1) {
        const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 8), bulbMat)
        caravan.add(bulb)
        van.lights.push({ bulb, t: i / 10 })
      }
    }

    {
      const pivot = new THREE.Group()
      pivot.position.set(0, yt + 0.07, 2.27)
      caravan.add(pivot)
      const sk = new Sketch()
      sk.box(0.7, 0.03, 0.72, 0, 0.015, 0.36, 'glass')
      add('caravan', sk, pivot)
      van.skylight = pivot
    }
  }

  /* caravan interior, shown by cutting away the entrance side */
  const cabin = { group: new THREE.Group(), drawers: [], modules: [], doors: [] }
  caravan.add(cabin.group)
  {
    const y0 = 0.46
    const s = new Sketch()
    s.box(1.98, 0.02, 3.86, 0, y0 - 0.01, 3.34, 'floor', { lines: false })
    for (let x = -0.75; x < 1; x += 0.3) s.line(x, y0 + 0.002, 1.45, x, y0 + 0.002, 5.3, true)
    for (const [z, w, y, h] of [[2.32, 1.1, 1.6, 0.56], [3.98, 0.78, 1.62, 0.5]]) {
      s.box(0.012, h, w, -1.036, y, z, 'glass', { lines: false })
      s.rectX(-1.028, y, z, w + 0.06, h + 0.06)
    }
    s.box(1.1, 0.42, 0.012, 0, 1.68, 5.336, 'glass', { lines: false })
    s.rectZ(0, 1.68, 5.328, 1.16, 0.48)

    s.box(1.96, 0.42, 0.5, 0, y0 + 0.21, 1.72, 'paper')
    s.box(1.9, 0.1, 0.46, 0, y0 + 0.47, 1.72, 'hexDeep')
    s.box(1.9, 0.38, 0.1, 0, y0 + 0.72, 1.53, 'rug', { pitch: 0.12 })
    s.box(0.5, 0.42, 0.86, -0.74, y0 + 0.21, 2.43, 'paper')
    s.box(0.46, 0.1, 0.82, -0.74, y0 + 0.47, 2.43, 'hexDeep')
    s.box(0.1, 0.38, 0.82, -0.97, y0 + 0.74, 2.43, 'rug')
    s.box(0.8, 0.04, 0.62, 0.05, y0 + 0.72, 2.35, 'paper')
    s.cyl(0.05, y0 + 0.36, 2.35, 0.03, 0.03, 0.7, 'steel', { n: 8 })
    s.cyl(0.05, y0 + 0.012, 2.35, 0.16, 0.16, 0.02, 'steel', { n: 12 })
    s.cyl(-0.1, y0 + 0.79, 2.25, 0.04, 0.035, 0.1, 'hex', { n: 10 })
    s.box(0.24, 0.02, 0.18, 0.2, y0 + 0.75, 2.45, 'warm')

    s.box(0.6, 0.86, 1.35, -0.72, y0 + 0.43, 3.62, 'paper')
    s.box(0.64, 0.04, 1.39, -0.7, y0 + 0.88, 3.62, 'concrete')
    s.box(0.36, 0.012, 0.48, -0.72, y0 + 0.906, 3.25, 'dark', { lines: false })
    for (const z of [3.13, 3.37]) s.ringY(-0.72, y0 + 0.915, z, 0.08, 14)
    s.box(0.34, 0.012, 0.34, -0.72, y0 + 0.906, 3.98, 'steel')
    s.rectY(-0.72, y0 + 0.914, 3.98, 0.28, 0.28, true)
    s.cyl(-0.92, y0 + 1.0, 3.98, 0.015, 0.015, 0.2, 'steel', { n: 6 })
    s.line(-0.92, y0 + 1.1, 3.98, -0.78, y0 + 1.08, 3.98)
    s.box(0.02, 0.4, 0.5, -0.41, y0 + 0.43, 4.02, 'steel')
    s.box(0.02, 0.16, 0.03, -0.395, y0 + 0.5, 3.8, 'dark', { lines: false })
    s.box(0.02, 0.014, 0.56, -0.66, 1.93, 3.25, 'warm', { lines: false })

    s.box(1.98, 0.5, 0.86, 0, y0 + 0.25, 4.88, 'paper')
    s.box(1.92, 0.16, 0.82, 0, y0 + 0.58, 4.88, 'warm')
    s.box(1.0, 0.03, 0.84, 0.4, y0 + 0.675, 4.88, 'hex')
    for (const z of [4.66, 5.1]) s.box(0.34, 0.1, 0.3, -0.7, y0 + 0.71, z, 'paper')
    for (const z of [4.45, 5.3]) s.box(0.9, 0.02, 0.04, -0.82, 1.78, z, 'steel', { lines: false })
    s.box(0.04, 0.02, 0.86, -0.66, 1.78, 4.88, 'steel', { lines: false })
    add('cabin', s, cabin.group)

    const module = (sketch, x, y, z, delay) => {
      const pivot = new THREE.Group()
      pivot.position.set(x, y, z)
      pivot.scale.setScalar(0.001)
      cabin.group.add(pivot)
      add('cabin', sketch, pivot)
      cabin.modules.push({ pivot, delay })
      return pivot
    }
    const drawer = (parent, w, h, d, mat, base, y, z, reach, fill) => {
      const s2 = new Sketch()
      drawerTray(s2, w, h, d, mat, 'x')
      fill?.(s2, -h / 2 + 0.03)
      const pivot = new THREE.Group()
      pivot.position.set(base, y, z)
      parent.add(pivot)
      add('cabin', s2, pivot)
      cabin.drawers.push({ pivot, base, reach })
    }
    const locker = (x, y, z, w, h, d, delay) => {
      const s2 = new Sketch()
      const t = 0.02
      s2.box(d, t, w, 0, h / 2 - t / 2, 0, 'paper')
      s2.box(d, t, w, 0, -h / 2 + t / 2, 0, 'paper')
      s2.box(d, h, t, 0, 0, -w / 2 + t / 2, 'paper')
      s2.box(d, h, t, 0, 0, w / 2 - t / 2, 'paper')
      s2.box(t, h, w, -d / 2 + t / 2, 0, 0, 'paper')
      const pivot = module(s2, x, y, z, delay)
      const door = new THREE.Group()
      door.position.set(d / 2 + 0.012, h / 2, 0)
      pivot.add(door)
      const s3 = new Sketch()
      s3.box(0.024, h, w, 0, -h / 2, 0, 'hex')
      s3.hexX(0.014, -h / 2, 0, Math.min(h, w) * 0.22)
      s3.box(0.02, 0.025, w * 0.4, 0.016, -h + 0.04, 0, 'dark', { lines: false })
      add('cabin', s3, door)
      cabin.doors.push(door)
      const inner = new Sketch()
      inner.box(d * 0.6, h * 0.55, w * 0.36, -0.02, -h * 0.2, -w * 0.22, 'warm')
      inner.box(d * 0.6, h * 0.45, w * 0.3, -0.02, -h * 0.25, w * 0.2, 'hexDeep')
      add('cabin', inner, pivot)
    }

    const kitchen = new THREE.Group()
    cabin.group.add(kitchen)
    const cups = (s2, bed) => { for (const dz of [-0.08, 0.08]) s2.cyl(0, bed + 0.05, dz, 0.05, 0.04, 0.1, 'paper', { n: 10 }) }
    const pots = (s2, bed) => s2.cyl(0, bed + 0.05, 0, 0.13, 0.12, 0.1, 'steel', { n: 14 })
    const jars = (s2, bed) => { for (const dx of [-0.12, 0, 0.12]) s2.cyl(dx, bed + 0.06, 0, 0.04, 0.04, 0.12, 'warm', { n: 8 }) }
    ;[[y0 + 0.18, 3.13, pots], [y0 + 0.18, 3.52, pots], [y0 + 0.44, 3.13, cups], [y0 + 0.44, 3.52, jars], [y0 + 0.7, 3.13, jars], [y0 + 0.7, 3.52, cups]]
      .forEach(([y, z, fill], i) => drawer(kitchen, 0.36, 0.22, 0.5, i % 3 === 1 ? 'hexDeep' : 'hex', -0.684, y, z, 0.3 + (i % 2) * 0.04, fill))
    for (const z of [2.22, 2.64]) drawer(cabin.group, 0.36, 0.24, 0.4, 'hex', -0.704, y0 + 0.2, z, 0.26, cups)
    for (const z of [4.68, 5.08]) {
      drawer(cabin.group, 0.36, 0.3, 0.9, 'hexDeep', 0.526, y0 + 0.2, z, 0.55, (s2, bed) => {
        s2.box(0.5, 0.12, 0.26, -0.1, bed + 0.06, 0, 'rug')
        s2.box(0.24, 0.16, 0.24, 0.26, bed + 0.08, 0, 'steel')
      })
    }

    const molle = new Sketch()
    molle.box(0.02, 0.48, 0.62, 0, 0, 0, 'steel')
    for (let r = 0; r < 5; r += 1) {
      for (let c = 0; c < 6; c += 1) molle.line(0.012, -0.18 + r * 0.09, -0.27 + c * 0.1, 0.012, -0.18 + r * 0.09, -0.21 + c * 0.1, true)
    }
    molle.box(0.07, 0.16, 0.14, 0.045, -0.05, -0.18, 'hexDeep')
    molle.box(0.06, 0.12, 0.12, 0.04, -0.07, 0.0, 'rug')
    molle.box(0.03, 0.03, 0.22, 0.03, 0.13, 0.12, 'dark', { lines: false })
    for (const dz of [0.05, 0.12, 0.19]) molle.line(0.04, 0.13, dz, 0.04, 0.04, dz)
    for (const dz of [0.1, 0.22]) {
      molle.line(0.02, -0.1, dz, 0.06, -0.13, dz)
      molle.cyl(0.07, -0.19, dz, 0.035, 0.03, 0.08, 'hex', { n: 8 })
    }
    module(molle, -1.02, 1.66, 3.25, 0.05)
    locker(-0.84, 2.08, 3.25, 0.6, 0.28, 0.34, 0.2)
    locker(-0.84, 1.95, 4.67, 0.4, 0.3, 0.34, 0.35)
    locker(-0.84, 1.95, 5.09, 0.4, 0.3, 0.34, 0.42)

    const cases = new Sketch()
    caseBox(cases, 0.36, 0.22, 0.28, 0, 0.11, 0, 'hex', 1)
    caseBox(cases, 0.3, 0.18, 0.26, 0.04, 0.31, 0.01, 'steel', 1)
    cases.hexZ(0, 0.12, 0.144, 0.05)
    module(cases, 0.55, y0 + 0.52, 1.75, 0.55)
  }

  /* caravan shell is clipped on the entrance side to open the interior */
  const cut = {
    local: [new THREE.Plane(new THREE.Vector3(-1, 0, 0), 4), new THREE.Plane(new THREE.Vector3(0, -1, 0), 0.52)],
    planes: [new THREE.Plane(), new THREE.Plane()],
  }
  const clipFills = []
  {
    const keep = new Set([cabin.group, ...van.drawers.map((d) => d.pivot)])
    const clones = new Map()
    const visit = (o) => {
      if (keep.has(o)) return
      if (o.isLineSegments2) {
        o.material.clippingPlanes = cut.planes
        o.material.clipIntersection = true
      } else if (o.isMesh) {
        if (!clones.has(o.material)) {
          const c = o.material.clone()
          c.side = THREE.DoubleSide
          c.clippingPlanes = cut.planes
          c.clipIntersection = true
          clones.set(o.material, c)
          if (c.isMeshLambertMaterial) clipFills.push(c)
        }
        o.material = clones.get(o.material)
      }
      o.children.forEach(visit)
    }
    caravan.children.forEach(visit)
  }

  /* the camp that unfolds next to the caravan (local frame of the parked caravan) */
  const campItems = []
  function campItem(sketch, x, z, yaw, delay) {
    const pivot = new THREE.Group()
    pivot.position.set(x, 0, z)
    pivot.rotation.y = yaw
    pivot.scale.setScalar(0.001)
    campSite.add(pivot)
    add('campsite', sketch, pivot)
    campItems.push({ pivot, delay })
    return pivot
  }
  {
    const s = new Sketch()
    s.box(1.7, 0.02, 2.6, 0, 0.012, 0, 'rug')
    s.rectY(0, 0.024, 0, 1.5, 2.4, true)
    for (let i = 0; i < 3; i += 1) {
      const z = -0.8 + i * 0.8
      for (let k = 0; k < 6; k += 1) {
        const a0 = Math.PI / 6 + (k * Math.PI) / 3
        const a1 = Math.PI / 6 + ((k + 1) * Math.PI) / 3
        s.line(Math.cos(a0) * 0.22, 0.025, z + Math.sin(a0) * 0.22, Math.cos(a1) * 0.22, 0.025, z + Math.sin(a1) * 0.22, true)
      }
    }
    campItem(s, 2.25, 3.0, 0, 0)
  }
  {
    const s = new Sketch()
    s.box(0.62, 0.035, 0.92, 0, 0.7, 0, 'paper')
    for (const x of [-0.25, 0.25]) for (const z of [-0.38, 0.38]) s.box(0.03, 0.69, 0.03, x, 0.345, z, 'steel', { fine: true })
    s.cyl(0.08, 0.8, -0.22, 0.06, 0.07, 0.15, 'warm', { n: 10 })
    s.cyl(0.08, 0.89, -0.22, 0.0, 0.08, 0.04, 'dark', { n: 10 })
    for (const z of [0.1, 0.26]) s.cyl(-0.1, 0.76, z, 0.04, 0.035, 0.09, 'hex', { n: 10 })
    s.box(0.26, 0.02, 0.2, -0.08, 0.728, 0.05, 'steel')
    campItem(s, 2.3, 2.9, 0, 0.12)
  }
  const chair = () => {
    const s = new Sketch()
    s.box(0.46, 0.04, 0.42, 0, 0.42, 0, 'hexDeep')
    s.box(0.46, 0.44, 0.035, 0, 0.66, -0.23, 'hexDeep', { pitch: -0.18 })
    for (const x of [-0.21, 0.21]) {
      s.line(x, 0, -0.2, x, 0.42, 0.2)
      s.line(x, 0, 0.2, x, 0.42, -0.2)
      s.box(0.04, 0.03, 0.4, x * 1.12, 0.6, -0.02, 'steel', { fine: true })
    }
    return s
  }
  campItem(chair(), 2.45, 2.0, 0, 0.22)
  campItem(chair(), 2.45, 3.8, Math.PI, 0.28)
  {
    const s = new Sketch()
    for (let i = 0; i < 9; i += 1) {
      const a = (i / 9) * Math.PI * 2
      puff(s, Math.cos(a) * 0.4, 0.06, Math.sin(a) * 0.4, 0.09, i % 2 ? 'concrete' : 'steel')
    }
    s.box(0.62, 0.08, 0.1, 0, 0.06, 0, 'bark', { yaw: 0.6 })
    s.box(0.62, 0.08, 0.1, 0, 0.1, 0, 'bark', { yaw: -0.7 })
    const pivot = campItem(s, 4.6, 2.5, 0, 0.42)
    const f = new Sketch()
    f.cyl(0, 0.2, 0, 0.0, 0.16, 0.36, 'warm', { n: 8 })
    f.cyl(0.05, 0.16, 0.03, 0.0, 0.08, 0.2, 'autumnDeep', { n: 6 })
    const flame = new THREE.Group()
    flame.position.y = 0.06
    pivot.add(flame)
    add('campsite', f, flame)
    campSite.userData.flame = flame
  }
  {
    const s = new Sketch()
    s.cyl(0, 0.15, 0, 0.15, 0.15, 1.1, 'bark', { axis: 'z', n: 10 })
    s.ringZ(0, 0.15, 0.552, 0.1, 8, true)
    campItem(s, 5.45, 2.5, 0, 0.5)
    const s2 = new Sketch()
    s2.cyl(0, 0.14, 0, 0.14, 0.14, 0.9, 'bark', { axis: 'x', n: 10 })
    s2.ringX(0.452, 0.14, 0, 0.09, 8, true)
    campItem(s2, 4.6, 1.5, 0, 0.55)
  }
  {
    const s = new Sketch()
    const pts = []
    for (let i = 0; i < 12; i += 1) {
      const a = (i / 12) * Math.PI * 2
      pts.push([Math.cos(a) * 0.82, 0.01, Math.sin(a) * 1.02])
      pts.push([Math.cos(a) * 0.62, 0.62, Math.sin(a) * 0.78])
      pts.push([Math.cos(a) * 0.2, 0.95, Math.sin(a) * 0.26])
    }
    s.hull(pts, 'autumn')
    s.line(-0.32, 0.03, 1.0, 0, 0.72, 0.74)
    s.line(0.32, 0.03, 1.0, 0, 0.72, 0.74)
    s.line(-0.82, 0.02, 0, 0, 0.98, 0, true)
    s.line(0.82, 0.02, 0, 0, 0.98, 0, true)
    for (const [x, z] of [[-1.3, -0.9], [1.3, -0.9], [-1.3, 0.9], [1.3, 0.9]]) s.line(x * 0.5, 0.6, z * 0.6, x, 0, z * 1.3, true)
    campItem(s, 4.0, -1.7, 0.3, 0.3)
  }
  {
    const s = new Sketch()
    caseBox(s, 0.62, 0.38, 0.46, 0, 0.19, 0, 'hex', 1)
    caseBox(s, 0.62, 0.32, 0.46, 0, 0.54, 0, 'steel', 1)
    caseBox(s, 0.46, 0.28, 0.4, 0.62, 0.14, 0.02, 'hexDeep', 1)
    s.hexZ(0, 0.2, 0.24, 0.06)
    campItem(s, 1.85, -0.55, Math.PI / 2, 0.18)
    const c = new Sketch()
    c.box(0.5, 0.34, 0.34, 0, 0.17, 0, 'paper')
    c.box(0.52, 0.05, 0.36, 0, 0.36, 0, 'hex')
    c.cyl(0.45, 0.2, 0.05, 0.09, 0.09, 0.4, 'glass', { n: 10 })
    campItem(c, 1.95, 0.9, Math.PI / 2, 0.24)
  }

  return {
    root,
    groups,
    movers,
    bulbs,
    ground: groundMaterial,
    backdrop,
    ambient,
    tv: { corners: tvCorners, material: tvMaterial },
    clipFills,
    rig: { vehicle, caravan, van, camp: campItems, site: campSite, carWheels, cabin, cut },
  }
}

export const CHAPTERS = 6

export const focusMap = {
  hero: [],
  road: ['car', 'trunk', 'table'],
  wall: ['wall'],
  camp: ['camp', 'roof', 'table'],
  rack: ['rack'],
  kitchen: ['kitchen'],
  kids: ['kids'],
  outro: [],
  tv: [],
}

export const shots = [
  { id: 'hero', pos: [3.2, 9.0, 17.6], look: [-1.6, 2.0, -1.4], fov: 36 },
  { id: 'road', pos: [-3.9, 3.1, 7.9], look: [-6.0, 0.95, 2.2], fov: 40 },
  { id: 'wall', pos: [-6.0, 5.0, 0.9], look: [-9.2, 1.1, -1.7], fov: 44 },
  { id: 'camp', pos: [-1.6, 4.6, 5.4], look: [-5.3, 1.1, 0.9], fov: 42 },
  { id: 'rack', pos: [-3.95, 2.9, 0.6], look: [-4.55, 0.95, -3.1], fov: 46 },
  { id: 'kitchen', pos: [4.6, 3.8, 3.3], look: [4.6, 1.1, -2.9], fov: 42 },
  { id: 'kids', pos: [2.4, 4.4, 6.9], look: [4.6, 0.6, 1.3], fov: 42 },
  { id: 'outro', pos: [1.6, 8.6, 11.8], look: [-1.2, 0.6, -1.4], fov: 38 },
  { id: 'tv', pos: [TV.x, TV.y, TV.z + 1.14], look: [TV.x, TV.y, Z0], fov: 36 },
  { id: 'browse', pos: [TV.x, TV.y, TV.z + 1.14], look: [TV.x, TV.y, Z0], fov: 36 },
  { id: 'exit', pos: [1.2, 6.2, 16.4], look: [-6.0, 0.4, 5.6], fov: 40 },
  { id: 'hitch', pos: [-5.2, 3.6, 22.4], look: [-12.4, 0.0, ROAD_Z], fov: 38 },
  { id: 'drive', pos: [4.0, 5.2, 21.5], look: [4.0, 0.0, ROAD_Z], fov: 40 },
  { id: 'arrive', pos: [15.8, 4.6, 15.2], look: [25.4, 0.2, 4.2], fov: 40 },
  { id: 'site', pos: [22.0, 4.6, 18.0], look: [23.5, 0.6, 5.3], fov: 40 },
  { id: 'inside', pos: toWorld(caravanEnd, 6.8, 3.2, 4.1), look: toWorld(caravanEnd, -0.3, 0.9, 3.85), fov: 40 },
  { id: 'modules', pos: toWorld(caravanEnd, 6.0, 2.4, 5.0), look: toWorld(caravanEnd, -0.4, 1.15, 4.45), fov: 40 },
]

export const pins = {
  modules: [
    { at: toWorld(caravanEnd, -0.3, 0.95, 3.3), label: 'Kitchen unit with drawers' },
    { at: toWorld(caravanEnd, -1.0, 1.8, 3.1), label: 'MOLLE panel' },
    { at: toWorld(caravanEnd, -0.6, 2.05, 4.9), label: 'Wall-mounted cases' },
    { at: toWorld(caravanEnd, 1.35, 0.75, 4.88), label: 'Drawers under the bed' },
    { at: toWorld(caravanEnd, -0.4, 0.68, 2.43), label: 'Sofa with drawers' },
  ],
  site: [
    { at: toWorld(caravanEnd, 2.9, 1.95, 3.0), label: 'Awning' },
    { at: toWorld(caravanEnd, 1.5, 0.95, 1.95), label: 'Storage chest modules' },
    { at: toWorld(caravanEnd, 2.3, 0.74, 2.9), label: 'Table and camping chairs' },
  ],
  road: [
    { at: [CX - 0.42, 1.12, CZ + 2.75], label: 'Car kitchen' },
    { at: [CX + 0.42, 1.08, CZ + 2.95], label: 'Cookware module' },
    { at: [CX + 1.2, 1.06, CZ + 1.7], label: 'Magnetic table' },
  ],
  wall: [
    { at: [X0 + 0.05, 1.75, -2.4], label: 'MOLLE panels' },
    { at: [-8.9, 0.98, -0.4], label: 'Tool foam insert' },
    { at: [X0 + 0.07, 2.05, -2.8], label: 'Magnetic hooks' },
  ],
  camp: [
    { at: [CX, 2.45, CZ + 1.3], label: 'Expedition roof rack' },
    { at: [-4.25, 1.0, 2.3], label: 'Camping furniture' },
    { at: [-4.2, 0.12, 3.1], label: 'Seat pad cushion' },
  ],
  rack: [
    { at: [-4.5, 2.4, -3.6], label: 'Cases and flight cases' },
    { at: [-4.55, 0.55, -2.55], label: 'EVA foam insert' },
    { at: [-3.88, 1.15, -2.5], label: 'Case for film equipment' },
  ],
  kitchen: [
    { at: [4.3, 1.0, -2.9], label: 'Pull-out modules' },
    { at: [3.9, 1.36, Z0 + 0.05], label: 'Magnetic hooks' },
  ],
  kids: [
    { at: [3.5, 1.3, 0.4], label: 'Storage cells' },
    { at: [5.3, 0.4, 1.4], label: 'Drawers under the bed' },
  ],
}
