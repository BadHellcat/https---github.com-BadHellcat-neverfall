import * as THREE from 'three'

import { Sketch } from './sketch.js'

/* Exterior of the caravan. Modules mount on the entrance side, the roof and the rear.
   Fill materials are shared with the homepage scene and must not be disposed. */

const hw = 1.05
const yb = 0.46
const yt = 2.28
const zf = 1.28
const zr = 5.32
const AXLE = 3.42

function wheel(s, x, y, z, side, axis = 'x') {
  s.cyl(x, y, z, 0.34, 0.34, 0.16, 'dark', { axis, n: 18 })
  const face = (axis === 'z' ? z : x) + side * 0.09
  const ring = axis === 'z' ? (px, py, pz, r, n) => s.ringZ(px, py, pz, r, n) : (px, py, pz, r, n) => s.ringX(px, py, pz, r, n)
  ring(axis === 'z' ? x : face, y, axis === 'z' ? face : z, 0.24, 16)
  ring(axis === 'z' ? x : face, y, axis === 'z' ? face : z, 0.08, 8)
  for (let i = 0; i < 5; i += 1) {
    const a = (i / 5) * Math.PI * 2
    const inner = 0.08
    const outer = 0.24
    if (axis === 'z') {
      s.line(x + Math.cos(a) * inner, y + Math.sin(a) * inner, face, x + Math.cos(a) * outer, y + Math.sin(a) * outer, face)
    } else {
      s.line(face, y + Math.sin(a) * inner, z + Math.cos(a) * inner, face, y + Math.sin(a) * outer, z + Math.cos(a) * outer)
    }
  }
  s.cyl(x, y, z, 0.035, 0.035, 0.2, 'steel', { axis, n: 8, lines: false })
}

function tray(s, w, h, d, mat) {
  const t = 0.016
  s.box(d, t, w, 0, -h / 2 + t / 2, 0, 'paper')
  s.box(d, h, t, 0, 0, -w / 2 + t / 2, 'paper')
  s.box(d, h, t, 0, 0, w / 2 - t / 2, 'paper')
  s.box(t, h, w, -d / 2 + t / 2, 0, 0, 'paper')
  s.box(0.022, h + 0.02, w + 0.02, d / 2 + 0.012, 0, 0, mat)
  s.box(0.028, 0.018, w * 0.42, d / 2 + 0.03, h * 0.12, 0, 'dark', { lines: false })
  s.box(0.012, 0.03, 0.05, d / 2 + 0.034, -h * 0.22, 0, 'steel', { lines: false })
}

export function createCaravanStudio() {
  const root = new THREE.Group()
  const exterior = new THREE.Group()
  const interior = new THREE.Group()
  interior.visible = false
  root.add(exterior, interior)
  const lineMats = []
  const parts = {
    awning: new THREE.Group(),
    table: new THREE.Group(),
    rack: new THREE.Group(),
    spare: new THREE.Group(),
    ladder: new THREE.Group(),
    hooks: new THREE.Group(),
    drawerBox: new THREE.Group(),
    drawers: [],
    molle: [],
    boxes: [],
    inKitchen: new THREE.Group(),
    inMolle: new THREE.Group(),
    inTable: new THREE.Group(),
    inCases: new THREE.Group(),
    inDrawers: [],
    inLockers: [],
    inBed: [],
    inSofa: [],
  }

  const place = (sketch, parent) => {
    const group = sketch.build('van')
    parent.add(group)
    lineMats.push(group.userData.ink, group.userData.fine)
    return group
  }

  const pivoted = (id, cx, cy, cz, parent = exterior) => {
    const pivot = parts[id]
    pivot.position.set(cx, cy, cz)
    const inner = new THREE.Group()
    inner.position.set(-cx, -cy, -cz)
    pivot.add(inner)
    parent.add(pivot)
    return inner
  }

  {
    const s = new Sketch()
    for (const x of [-0.72, 0.72]) s.box(0.07, 0.1, zr - zf, x, 0.34, (zf + zr) / 2, 'steel')
    for (const z of [zf + 0.15, AXLE, zr - 0.18]) s.box(1.55, 0.07, 0.07, 0, 0.34, z, 'steel')
    for (const side of [-1, 1]) {
      s.line(side * 0.08, 0.48, 0.22, side * 0.72, 0.4, zf + 0.12)
      s.line(side * 0.08, 0.4, 0.22, side * 0.72, 0.32, zf + 0.12)
      s.box(0.05, 0.05, zf - 0.15, side * 0.28, 0.4, (zf + 0.2) / 2, 'steel', { lines: false })
    }
    s.box(0.14, 0.08, 0.34, 0, 0.46, 0.28, 'steel')
    s.box(0.18, 0.1, 0.2, 0, 0.52, 0.02, 'dark')
    s.box(0.04, 0.04, 0.28, 0, 0.6, 0.16, 'steel', { pitch: -0.35 })
    s.line(-0.08, 0.48, 0.04, -0.16, 0.36, -0.16, true)
    s.line(0.08, 0.48, 0.04, 0.16, 0.36, -0.16, true)
    s.cyl(0.32, 0.16, 0.55, 0.07, 0.07, 0.04, 'dark', { axis: 'x', n: 12 })
    s.cyl(0.32, 0.42, 0.55, 0.025, 0.025, 0.52, 'steel', { n: 8 })
    s.box(0.1, 0.06, 0.1, 0.32, 0.28, 0.55, 'dark')

    s.box(0.78, 0.36, 0.4, 0, 0.62, 0.98, 'hex')
    s.box(0.84, 0.035, 0.44, 0, 0.82, 0.98, 'paper')
    s.hexZ(0, 0.62, 0.77, 0.07)
    s.line(-0.28, 0.5, 0.77, 0.28, 0.5, 0.77, true)

    s.hull([
      [-hw, yb, zf + 0.18], [hw, yb, zf + 0.18],
      [-hw, 0.82, zf], [hw, 0.82, zf],
      [-hw, 1.18, zf + 0.04], [hw, 1.18, zf + 0.04],
      [-hw, yt - 0.12, zf + 0.55], [hw, yt - 0.12, zf + 0.55],
      [-hw + 0.06, yt, zf + 0.78], [hw - 0.06, yt, zf + 0.78],
      [-hw + 0.06, yt, zr - 0.18], [hw - 0.06, yt, zr - 0.18],
      [-hw, yt - 0.12, zr], [hw, yt - 0.12, zr],
      [-hw, yb, zr], [hw, yb, zr],
    ], 'paper')

    const slant = Math.atan2(0.55, yt - 0.12 - 1.18)
    s.box(1.7, 0.62, 0.03, 0, 1.7, zf + 0.26, 'glass', { pitch: slant })
    s.box(1.82, 0.72, 0.012, 0, 1.7, zf + 0.25, 'steel', { pitch: slant, fine: true })
    s.line(-0.55, 1.55, zf + 0.18, -0.15, 1.85, zf + 0.34, true)
    s.line(0.55, 1.55, zf + 0.18, 0.15, 1.85, zf + 0.34, true)
    s.hexZ(0, 0.98, zf - 0.01, 0.1)
    for (const x of [-0.82, 0.82]) s.box(0.16, 0.05, 0.03, x, 1.02, zf - 0.01, 'warm')

    for (const side of [-1, 1]) {
      const x = side * (hw + 0.004)
      s.box(0.012, 0.06, zr - zf - 0.3, x, 1.22, (zf + zr) / 2 + 0.1, 'hexDeep', { lines: false })
      s.box(0.012, 0.02, zr - zf - 0.3, x, 1.08, (zf + zr) / 2 + 0.1, 'hex', { lines: false })
      s.line(x, 0.64, zf + 0.2, x, 0.64, zr - 0.04, true)
      s.line(x, yt - 0.08, zf + 0.7, x, yt - 0.08, zr - 0.08, true)
      const arch = []
      for (let i = 0; i <= 14; i += 1) {
        const a = (i / 14) * Math.PI
        arch.push([yb - 0.02 + Math.sin(a) * 0.28, AXLE + Math.cos(a) * 0.52])
      }
      s.hull(arch.flatMap(([y, z]) => [[side * (hw - 0.01), y, z], [side * (hw + 0.012), y, z]]), 'dark', { lines: false })
      for (let i = 0; i < arch.length - 1; i += 1) {
        s.line(side * (hw + 0.016), arch[i][0], arch[i][1], side * (hw + 0.016), arch[i + 1][0], arch[i + 1][1])
      }
      s.box(0.02, 0.16, 0.1, side * 0.98, 0.2, AXLE + 0.7, 'dark', { lines: false })
    }

    const frame = (x, y, z, w, h, side) => {
      s.box(0.018, h + 0.07, w + 0.07, x, y, z, 'steel', { fine: true })
      s.box(0.02, h, w, x + side * 0.012, y, z, 'glass')
      s.line(x + side * 0.024, y, z - w / 2, x + side * 0.024, y, z + w / 2, true)
    }
    frame(hw + 0.01, 1.68, 2.7, 0.62, 0.42, 1)
    frame(hw + 0.01, 1.66, 3.55, 0.7, 0.46, 1)
    frame(-hw - 0.01, 1.66, 2.5, 0.9, 0.46, -1)
    frame(-hw - 0.01, 1.64, 3.9, 0.62, 0.4, -1)

    s.box(0.04, 1.55, 0.62, hw + 0.03, 1.28, 4.42, 'paper')
    s.box(0.02, 0.32, 0.28, hw + 0.055, 1.7, 4.42, 'glass')
    s.box(0.03, 0.035, 0.1, hw + 0.06, 1.15, 4.16, 'dark', { lines: false })
    s.hexX(hw + 0.055, 0.85, 4.42, 0.06)
    s.box(0.01, 0.025, 0.4, hw + 0.052, 1.32, 4.42, 'hexDeep', { lines: false })
    s.box(0.36, 0.035, 0.52, hw + 0.16, 0.5, 4.42, 'steel')
    for (const z of [4.22, 4.62]) s.box(0.03, 0.16, 0.03, hw + 0.3, 0.4, z, 'dark', { lines: false })
    for (let i = 1; i < 4; i += 1) s.line(hw + 0.04 + i * 0.07, 0.52, 4.18, hw + 0.04 + i * 0.07, 0.52, 4.66, true)

    s.box(1.05, 0.4, 0.02, 0, 1.7, zr + 0.012, 'glass')
    s.rectZ(0, 1.7, zr + 0.024, 1.14, 0.48)
    for (const x of [-0.78, 0.78]) {
      s.box(0.16, 0.1, 0.03, x, 0.78, zr + 0.016, 'apple')
      s.box(0.1, 0.045, 0.02, x, 0.9, zr + 0.02, 'warm', { lines: false })
    }
    s.box(0.42, 0.1, 0.02, 0, 0.62, zr + 0.014, 'paper')
    s.box(1.9, 0.07, 0.08, 0, 0.42, zr + 0.04, 'steel')
    s.box(0.16, 0.05, 0.02, -hw - 0.01, 0.7, zf + 0.35, 'warm', { lines: false })
    s.box(0.16, 0.05, 0.02, hw + 0.01, 0.7, zf + 0.35, 'warm', { lines: false })

    wheel(s, hw + 0.02, 0.34, AXLE, 1)
    wheel(s, -hw - 0.02, 0.34, AXLE, -1)

    for (const [x, z] of [[-0.82, zf + 0.45], [0.82, zf + 0.45], [-0.82, zr - 0.22], [0.82, zr - 0.22]]) {
      s.box(0.045, 0.28, 0.045, x, yb - 0.16, z, 'steel')
      s.box(0.12, 0.025, 0.12, x, yb - 0.31, z, 'dark')
    }

    place(s, exterior)
  }

  const cups = (s) => {
    for (const dz of [-0.07, 0.07]) s.cyl(-0.06, -0.02, dz, 0.04, 0.035, 0.08, 'paper', { n: 8 })
  }
  const pots = (s) => s.cyl(-0.05, -0.02, 0, 0.1, 0.09, 0.07, 'steel', { n: 12 })
  {
    const g = pivoted('drawerBox', hw + 0.1, 0.88, 1.97)
    const s = new Sketch()
    s.box(0.16, 0.56, 0.82, hw + 0.08, 0.88, 1.97, 'steel')
    s.box(0.02, 0.5, 0.74, hw + 0.16, 0.88, 1.97, 'hex', { lines: false })
    for (const z of [1.78, 2.16]) for (const y of [0.76, 1.0]) s.rectX(hw + 0.17, y, z, 0.3, 0.16, true)
    place(s, g)
  }

  ;[
    [1.34, 0.76, 1.78, cups],
    [1.34, 0.76, 2.16, pots],
    [1.34, 1.0, 1.78, pots],
    [1.34, 1.0, 2.16, cups],
  ].forEach(([x, y, z, fill], i) => {
    const g = new THREE.Group()
    g.position.set(x, y, z)
    exterior.add(g)
    const s = new Sketch()
    tray(s, 0.32, 0.18, 0.46, i % 2 ? 'hexDeep' : 'hex')
    s.box(0.4, 0.012, 0.016, -0.02, 0.1, -0.15, 'steel', { lines: false })
    s.box(0.4, 0.012, 0.016, -0.02, 0.1, 0.15, 'steel', { lines: false })
    fill(s)
    place(s, g)
    parts.drawers.push(g)
  })

  ;[
    [1.08, 1.12, 3.05],
    [1.08, 1.12, 3.72],
  ].forEach(([x, y, z]) => {
    const g = new THREE.Group()
    g.position.set(x, y, z)
    exterior.add(g)
    const s = new Sketch()
    s.box(0.02, 0.42, 0.52, 0, 0, 0, 'steel')
    for (let r = 0; r < 6; r += 1) {
      for (let c = 0; c < 7; c += 1) {
        s.line(0.012, -0.16 + r * 0.064, -0.21 + c * 0.07, 0.012, -0.16 + r * 0.064, -0.16 + c * 0.07, true)
      }
    }
    s.box(0.06, 0.14, 0.12, 0.04, -0.06, -0.12, 'hexDeep')
    s.box(0.05, 0.1, 0.1, 0.035, -0.08, 0.02, 'rug')
    s.box(0.025, 0.02, 0.18, 0.02, 0.14, 0.1, 'dark', { lines: false })
    for (const dz of [0.04, 0.1, 0.16]) s.line(0.03, 0.14, dz, 0.03, 0.05, dz)
    place(s, g)
    parts.molle.push(g)
  })

  {
    const g = pivoted('table', 1.55, 0.95, 4.85)
    const s = new Sketch()
    s.box(0.02, 0.16, 0.22, hw + 0.02, 1.05, 4.85, 'steel')
    s.cyl(hw + 0.04, 1.12, 4.78, 0.035, 0.035, 0.02, 'dark', { axis: 'x', n: 10 })
    s.cyl(hw + 0.04, 1.12, 4.92, 0.035, 0.035, 0.02, 'dark', { axis: 'x', n: 10 })
    s.box(0.62, 0.028, 0.42, 1.48, 0.96, 4.85, 'paper')
    for (let i = 0; i < 4; i += 1) s.line(1.24, 0.976, 4.7 + i * 0.1, 1.72, 0.976, 4.7 + i * 0.1, true)
    for (let i = 0; i < 5; i += 1) s.line(1.28 + i * 0.1, 0.976, 4.66, 1.28 + i * 0.1, 0.976, 5.04, true)
    s.box(0.03, 0.42, 0.03, 1.62, 0.74, 4.7, 'steel')
    s.box(0.03, 0.42, 0.03, 1.62, 0.74, 5.0, 'steel')
    s.cyl(1.3, 1.0, 4.72, 0.035, 0.03, 0.08, 'hex', { n: 8 })
    place(s, g)
  }

  {
    const g = pivoted('awning', 2.15, 1.7, 3.35)
    const s = new Sketch()
    s.box(0.08, 0.1, 2.3, hw + 0.06, yt - 0.1, 3.35, 'steel')
    s.box(1.7, 0.018, 2.15, hw + 0.95, yt - 0.02, 3.35, 'hex')
    for (let i = 0; i < 6; i += 1) s.line(hw + 0.08, yt - 0.008, 2.4 + i * 0.38, hw + 1.75, yt - 0.008, 2.4 + i * 0.38, true)
    s.box(0.016, 0.1, 2.15, hw + 1.78, yt - 0.08, 3.35, 'hexDeep')
    for (const z of [2.45, 4.25]) {
      s.box(0.03, 1.85, 0.03, hw + 1.75, yt - 1.02, z, 'steel')
      s.box(0.1, 0.02, 0.1, hw + 1.75, yt - 1.94, z, 'dark')
    }
    for (let i = 0; i < 6; i += 1) s.cyl(hw + 0.9, yt - 0.14, 2.5 + i * 0.34, 0.025, 0.025, 0.035, 'warm', { n: 8 })
    place(s, g)
  }

  ;[
    [0.15, yt + 0.2, 2.35, 0.7, 0.28, 0.55],
    [-0.2, yt + 0.16, 3.4, 0.55, 0.22, 0.48],
    [0.1, yt + 0.18, 4.5, 0.62, 0.24, 0.5],
  ].forEach(([x, y, z, w, h, d]) => {
    const g = new THREE.Group()
    g.position.set(x, y, z)
    exterior.add(g)
    const s = new Sketch()
    s.box(w, h, d, 0, 0, 0, 'hex')
    s.line(-w / 2, h * 0.15, -d / 2, w / 2, h * 0.15, -d / 2, true)
    s.line(-w / 2, h * 0.15, d / 2, w / 2, h * 0.15, d / 2, true)
    s.box(w * 0.22, 0.02, 0.03, 0, h * 0.2, d / 2 + 0.01, 'dark', { lines: false })
    s.box(0.04, 0.05, 0.03, -w * 0.28, h * 0.05, d / 2 + 0.01, 'steel')
    s.box(0.04, 0.05, 0.03, w * 0.28, h * 0.05, d / 2 + 0.01, 'steel')
    s.hexZ(0, 0, d / 2 + 0.012, Math.min(w, h) * 0.16)
    place(s, g)
    parts.boxes.push(g)
  })

  {
    const g = pivoted('rack', 0, yt + 0.08, 3.4)
    const s = new Sketch()
    for (const x of [-0.82, 0.82]) s.box(0.04, 0.04, 3.3, x, yt + 0.06, 3.45, 'steel')
    for (const z of [2.1, 3.3, 4.5]) s.box(1.68, 0.03, 0.04, 0, yt + 0.06, z, 'steel')
    s.box(0.18, 0.28, 0.22, -0.45, yt + 0.22, 2.15, 'hexDeep')
    s.box(0.18, 0.28, 0.22, -0.22, yt + 0.22, 2.15, 'steel')
    s.box(0.04, 0.02, 0.16, -0.45, yt + 0.37, 2.15, 'dark', { lines: false })
    s.box(0.04, 0.02, 0.16, -0.22, yt + 0.37, 2.15, 'dark', { lines: false })
    s.box(0.06, 0.04, 0.7, 0.55, yt + 0.1, 4.7, 'bark', { yaw: 0.4 })
    s.box(0.14, 0.02, 0.16, 0.78, yt + 0.1, 4.95, 'dark', { lines: false })
    place(s, g)
  }

  {
    const g = pivoted('spare', -0.42, 1.15, zr + 0.22)
    const s = new Sketch()
    wheel(s, -0.42, 1.15, zr + 0.18, 1, 'z')
    s.box(0.08, 0.08, 0.06, -0.42, 1.15, zr + 0.02, 'steel', { lines: false })
    place(s, g)
  }

  {
    const g = pivoted('ladder', 0.72, 1.35, zr + 0.12)
    const s = new Sketch()
    for (const x of [0.58, 0.86]) s.box(0.03, 1.7, 0.03, x, 1.35, zr + 0.1, 'steel')
    for (let i = 0; i < 6; i += 1) s.box(0.32, 0.025, 0.025, 0.72, 0.62 + i * 0.26, zr + 0.1, 'steel')
    s.box(0.04, 0.08, 0.08, 0.58, 2.18, zr - 0.02, 'dark', { lines: false })
    s.box(0.04, 0.08, 0.08, 0.86, 2.18, zr - 0.02, 'dark', { lines: false })
    place(s, g)
  }

  {
    const g = pivoted('hooks', 0.15, 1.35, zr + 0.04)
    const s = new Sketch()
    for (const x of [-0.05, 0.18, 0.4]) {
      s.cyl(x, 1.42, zr + 0.02, 0.028, 0.028, 0.02, 'dark', { axis: 'z', n: 10 })
      s.box(0.02, 0.07, 0.02, x, 1.36, zr + 0.04, 'steel')
      s.box(0.045, 0.02, 0.025, x, 1.32, zr + 0.05, 'steel')
    }
    place(s, g)
  }

  /* open salon: the near wall is simply not built, so the camera can look in */
  {
    const y0 = 0.46
    const s = new Sketch()
    s.box(2.05, 0.04, 3.9, 0, y0 - 0.02, 3.45, 'floor', { lines: false })
    for (let x = -0.7; x <= 0.7; x += 0.35) s.line(x, y0 + 0.004, 1.6, x, y0 + 0.004, 5.2, true)
    s.box(0.05, 1.7, 3.9, -1.02, 1.32, 3.45, 'wall')
    for (const [z, w, y, h] of [[2.4, 0.9, 1.58, 0.46], [3.9, 0.7, 1.6, 0.42]]) {
      s.box(0.02, h, w, -0.99, y, z, 'glass', { lines: false })
      s.rectX(-0.98, y, z, w + 0.06, h + 0.06)
    }
    s.box(2.05, 1.7, 0.05, 0, 1.32, 5.4, 'wall')
    s.box(0.9, 0.36, 0.02, 0, 1.66, 5.36, 'glass', { lines: false })
    s.rectZ(0, 1.66, 5.36, 0.98, 0.42)
    s.box(2.05, 0.5, 0.05, 0, 0.72, 1.5, 'wall')
    s.box(0.28, 0.05, 3.9, -0.9, 2.16, 3.45, 'paper')
    s.box(1.9, 0.4, 0.48, 0, y0 + 0.2, 1.78, 'paper')
    s.box(1.84, 0.08, 0.42, 0, y0 + 0.44, 1.78, 'hexDeep')
    s.box(1.84, 0.32, 0.07, 0, y0 + 0.66, 1.58, 'rug', { pitch: 0.12 })
    s.box(0.48, 0.4, 0.8, -0.74, y0 + 0.2, 2.5, 'paper')
    s.box(0.42, 0.08, 0.74, -0.74, y0 + 0.44, 2.5, 'hexDeep')
    s.box(0.07, 0.32, 0.74, -0.96, y0 + 0.68, 2.5, 'rug')
    s.box(1.9, 0.42, 0.82, 0, y0 + 0.21, 4.9, 'paper')
    s.box(1.84, 0.12, 0.76, 0, y0 + 0.48, 4.9, 'warm')
    s.box(0.7, 0.03, 0.7, 0.4, y0 + 0.56, 4.9, 'hex')
    place(s, interior)
  }

  {
    const g = pivoted('inKitchen', -0.7, 0.95, 3.6, interior)
    const y0 = 0.46
    const s = new Sketch()
    s.box(0.55, 0.82, 1.25, -0.72, y0 + 0.41, 3.6, 'paper')
    s.box(0.6, 0.035, 1.3, -0.7, y0 + 0.84, 3.6, 'concrete')
    s.box(0.32, 0.012, 0.42, -0.72, y0 + 0.87, 3.25, 'dark', { lines: false })
    for (const z of [3.14, 3.36]) s.ringY(-0.72, y0 + 0.88, z, 0.06, 10)
    s.box(0.28, 0.012, 0.28, -0.72, y0 + 0.87, 3.95, 'steel')
    s.cyl(-0.9, y0 + 0.98, 3.95, 0.014, 0.014, 0.16, 'steel', { n: 6 })
    s.box(0.018, 0.4, 0.42, -0.44, y0 + 0.42, 4.02, 'steel')
    place(s, g)
  }

  const mugs = (s) => {
    for (const dz of [-0.06, 0.06]) s.cyl(-0.04, -0.02, dz, 0.035, 0.03, 0.07, 'paper', { n: 8 })
  }
  ;[
    [0.78, 3.2, mugs],
    [0.78, 3.55, mugs],
    [1.0, 3.2, mugs],
    [1.0, 3.55, mugs],
    [1.22, 3.2, mugs],
    [1.22, 3.55, mugs],
  ].forEach(([y, z, fill], i) => {
    const g = new THREE.Group()
    g.position.set(-0.42, y, z)
    interior.add(g)
    const s = new Sketch()
    tray(s, 0.3, 0.16, 0.42, i % 2 ? 'hexDeep' : 'hex')
    fill(s)
    place(s, g)
    parts.inDrawers.push(g)
  })
  ;[[2.28], [2.68]].forEach(([z]) => {
    const g = new THREE.Group()
    g.position.set(-0.48, 0.68, z)
    interior.add(g)
    const s = new Sketch()
    tray(s, 0.3, 0.18, 0.38, 'hex')
    mugs(s)
    place(s, g)
    parts.inSofa.push(g)
  })
  ;[[4.7], [5.08]].forEach(([z]) => {
    const g = new THREE.Group()
    g.position.set(0.72, 0.68, z)
    interior.add(g)
    const s = new Sketch()
    tray(s, 0.32, 0.22, 0.7, 'hexDeep')
    s.box(0.36, 0.08, 0.2, -0.04, -0.04, 0, 'rug')
    place(s, g)
    parts.inBed.push(g)
  })

  {
    const g = pivoted('inMolle', -0.98, 1.55, 3.15, interior)
    const s = new Sketch()
    s.box(0.02, 0.4, 0.5, -0.98, 1.55, 3.15, 'steel')
    for (let r = 0; r < 5; r += 1) {
      for (let c = 0; c < 6; c += 1) s.line(-0.96, 1.4 + r * 0.07, 2.95 + c * 0.08, -0.96, 1.4 + r * 0.07, 3.0 + c * 0.08, true)
    }
    s.box(0.05, 0.12, 0.1, -0.94, 1.48, 3.0, 'hexDeep')
    s.box(0.045, 0.1, 0.1, -0.94, 1.46, 3.22, 'rug')
    place(s, g)
  }

  ;[
    [-0.82, 2.02, 3.15, 0.52, 0.24, 0.3],
    [-0.82, 1.9, 4.55, 0.36, 0.26, 0.28],
    [-0.82, 1.9, 4.95, 0.36, 0.26, 0.28],
  ].forEach(([x, y, z, w, h, d]) => {
    const g = new THREE.Group()
    g.position.set(x, y, z)
    interior.add(g)
    const s = new Sketch()
    const t = 0.018
    s.box(d, t, w, 0, h / 2 - t / 2, 0, 'paper')
    s.box(d, t, w, 0, -h / 2 + t / 2, 0, 'paper')
    s.box(d, h, t, 0, 0, -w / 2 + t / 2, 'paper')
    s.box(d, h, t, 0, 0, w / 2 - t / 2, 'paper')
    s.box(t, h, w, -d / 2 + t / 2, 0, 0, 'paper')
    s.box(d * 0.5, h * 0.4, w * 0.28, -0.02, -h * 0.15, -w * 0.16, 'warm')
    place(s, g)
    const door = new THREE.Group()
    door.position.set(d / 2, h / 2, 0)
    door.rotation.z = 1.1
    g.add(door)
    const face = new Sketch()
    face.box(0.02, h, w, 0, -h / 2, 0, 'hex')
    face.hexX(0.014, -h / 2, 0, Math.min(h, w) * 0.2)
    place(face, door)
    parts.inLockers.push(g)
  })

  {
    const g = pivoted('inTable', 0.1, 0.85, 2.45, interior)
    const y0 = 0.46
    const s = new Sketch()
    s.box(0.62, 0.03, 0.48, 0.1, y0 + 0.7, 2.45, 'paper')
    s.cyl(0.1, y0 + 0.36, 2.45, 0.025, 0.025, 0.64, 'steel', { n: 8 })
    s.cyl(0.1, y0 + 0.02, 2.45, 0.12, 0.12, 0.02, 'steel', { n: 10 })
    s.cyl(-0.05, y0 + 0.76, 2.35, 0.032, 0.028, 0.08, 'hex', { n: 8 })
    place(s, g)
  }

  {
    const g = pivoted('inCases', 0.5, 0.7, 1.8, interior)
    const y0 = 0.46
    const s = new Sketch()
    s.box(0.32, 0.16, 0.24, 0.48, y0 + 0.56, 1.8, 'hex')
    s.box(0.26, 0.12, 0.2, 0.52, y0 + 0.7, 1.82, 'steel')
    s.hexZ(0.48, y0 + 0.56, 1.93, 0.04)
    place(s, g)
  }

  const shown = {
    awning: true,
    table: true,
    rack: true,
    spare: true,
    ladder: true,
    hooks: true,
    drawers: 4,
    molle: 2,
    boxes: 2,
  }

  const focus = {
    awning: new THREE.Vector3(2.2, 1.7, 3.3),
    drawers: new THREE.Vector3(1.6, 0.9, 2.0),
    molle: new THREE.Vector3(1.5, 1.15, 3.4),
    table: new THREE.Vector3(1.7, 1.0, 4.85),
    boxes: new THREE.Vector3(0.1, 2.45, 3.5),
    rack: new THREE.Vector3(0, 2.35, 3.3),
    spare: new THREE.Vector3(-0.3, 1.15, 5.5),
    ladder: new THREE.Vector3(0.7, 1.4, 5.5),
    hooks: new THREE.Vector3(0.2, 1.3, 5.5),
    inKitchen: new THREE.Vector3(-0.4, 1.0, 3.6),
    inDrawers: new THREE.Vector3(-0.15, 0.95, 3.4),
    inMolle: new THREE.Vector3(-0.7, 1.55, 3.15),
    inLockers: new THREE.Vector3(-0.4, 1.9, 4.2),
    inTable: new THREE.Vector3(0.15, 0.95, 2.45),
    inBed: new THREE.Vector3(0.4, 0.75, 4.9),
    inSofa: new THREE.Vector3(-0.2, 0.75, 2.5),
    inCases: new THREE.Vector3(0.45, 0.85, 1.8),
  }

  function dispose() {
    root.traverse((obj) => {
      obj.geometry?.dispose()
      const list = Array.isArray(obj.material) ? obj.material : [obj.material]
      for (const material of list) if (material?.isLineMaterial) material.dispose()
    })
  }

  return { root, exterior, interior, lineMats, parts, shown, focus, dispose }
}
