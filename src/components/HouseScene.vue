<script setup>
import { onBeforeUnmount, onMounted, ref } from 'vue'
import * as THREE from 'three'
import { CHAPTERS, createHouse, focusMap, pins, shots } from '../scene/house.js'
import { ROAD_Y, caravanPose, carPose, carSteer } from '../scene/voyage.js'
import { fillMaterials } from '../scene/sketch.js'
import { sceneState } from '../scene/store.js'
import { ui } from '../lib/ui.js'

const emit = defineEmits(['ready', 'fallback'])

const canvas = ref(null)
const pinEls = ref([])

const pinList = shots.flatMap((shot, index) => (pins[shot.id] || []).map((pin, j) => ({ ...pin, index, j })))

let renderer
let frame = 0
let disposeFns = []

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v))
const smooth = (v) => v * v * (3 - 2 * v)
const lerp = (a, b, k) => a + (b - a) * k

function quadMatrix(W, H, q) {
  const [[x0, y0], [x1, y1], [x2, y2], [x3, y3]] = q
  const sx = x0 - x1 + x2 - x3
  const sy = y0 - y1 + y2 - y3
  let g = 0
  let h = 0
  if (Math.abs(sx) > 1e-6 || Math.abs(sy) > 1e-6) {
    const dx1 = x1 - x2
    const dx2 = x3 - x2
    const dy1 = y1 - y2
    const dy2 = y3 - y2
    const det = dx1 * dy2 - dx2 * dy1
    g = (sx * dy2 - dx2 * sy) / det
    h = (dx1 * sy - sx * dy1) / det
  }
  const a = x1 - x0 + g * x1
  const b = x3 - x0 + h * x3
  const d = y1 - y0 + g * y1
  const e = y3 - y0 + h * y3
  const m = [a / W, d / W, 0, g / W, b / H, e / H, 0, h / H, 0, 0, 1, 0, x0, y0, 0, 1]
  return `matrix3d(${m.map((v) => +v.toFixed(8)).join(',')})`
}

function overlaps(a, b) {
  return a.l < b.r && a.r > b.l && a.t < b.b && a.b > b.t
}

onMounted(() => {
  try {
    renderer = new THREE.WebGLRenderer({ canvas: canvas.value, antialias: true, alpha: true, powerPreference: 'high-performance' })
  } catch {
    emit('fallback')
    return
  }

  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
  renderer.setClearColor(0x000000, 0)
  renderer.localClippingEnabled = true

  const scene = new THREE.Scene()
  scene.add(new THREE.HemisphereLight(0xffffff, 0xd9deef, 2.3))
  const sun = new THREE.DirectionalLight(0xffffff, 1.25)
  sun.position.set(6, 12, 8)
  scene.add(sun)

  const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 140)
  const { root, groups, movers, bulbs, tv, ground, backdrop, ambient, rig, clipFills } = createHouse()
  scene.add(root)

  const lineMats = []
  const groupList = Object.entries(groups).flatMap(([name, list]) => list.map((g) => ({ name, g })))
  for (const { g } of groupList) lineMats.push(g.userData.ink, g.userData.fine)

  const fills = [...fillMaterials(), ...clipFills]
  let drawing = !sceneState.reduced
  if (drawing) {
    for (const { g } of groupList) {
      g.userData.ink.dashed = true
      g.userData.fine.dashed = true
      g.userData.ink.dashSize = 0
      g.userData.fine.dashSize = 0
      g.userData.ink.gapSize = g.userData.inkLen * 2 + 1
      g.userData.fine.gapSize = g.userData.fineLen * 2 + 1
    }
    for (const m of fills) {
      m.transparent = true
      m.opacity = 0
      m.needsUpdate = true
    }
  }

  const shotIndex = Object.fromEntries(shots.map((s, i) => [s.id, i]))
  const chapterIds = shots.map((s) => s.id)
  const tvShot = shotIndex.tv
  const outroShot = shotIndex.outro
  const browseShot = shotIndex.browse
  const exitShot = shotIndex.exit
  const hitchShot = shotIndex.hitch
  const arriveShot = shotIndex.arrive
  const siteShot = shotIndex.site
  const insideShot = shotIndex.inside
  const modulesShot = shotIndex.modules

  const focusWeights = {}
  const pos = new THREE.Vector3(...shots[0].pos).multiplyScalar(1.35)
  const look = new THREE.Vector3(...shots[0].look)
  const tmpA = new THREE.Vector3()
  const tmpB = new THREE.Vector3()
  const proj = new THREE.Vector3()
  const pointer = { x: 0, y: 0, sx: 0, sy: 0 }
  const tvQuad = [[0, 0], [0, 0], [0, 0], [0, 0]]
  let tvEl = null
  let tvState = ''
  let cards = null
  let width = 1
  let height = 1
  let smoothT = sceneState.t
  let fov = shots[0].fov
  let shift = 0
  let lift = 0
  const start = performance.now()
  let introStart = 0

  function shotPos(i, out) {
    const s = shots[i]
    out.set(...s.pos)
    if (i === tvShot) {
      const aspect = width / height
      const half = THREE.MathUtils.degToRad(s.fov / 2)
      const fit = (0.7 / Math.tan(half)) / Math.min(aspect, 16 / 9)
      const dist = Math.max(s.pos[2] - s.look[2], fit)
      out.z = s.look[2] + dist
    }
    return out
  }

  function resize() {
    const host = canvas.value.parentElement
    width = host.clientWidth || window.innerWidth
    height = host.clientHeight || window.innerHeight
    renderer.setSize(width, height, false)
    camera.aspect = width / height
    for (const m of lineMats) m.resolution.set(width, height)
  }

  function onPointer(e) {
    pointer.x = (e.clientX / width) * 2 - 1
    pointer.y = (e.clientY / height) * 2 - 1
  }

  resize()
  window.addEventListener('resize', resize)
  window.addEventListener('pointermove', onPointer, { passive: true })
  disposeFns.push(() => window.removeEventListener('resize', resize))
  disposeFns.push(() => window.removeEventListener('pointermove', onPointer))

  function updateIntro(intro) {
    let done = true
    groupList.forEach(({ name, g }, k) => {
      const delay = name === 'shell' ? 0 : 0.14 + (k % 9) * 0.045
      const p = clamp((intro - delay) / (name === 'shell' ? 0.5 : 0.42))
      const e = 1 - (1 - p) ** 2
      if (p < 1) done = false
      g.userData.ink.dashSize = g.userData.inkLen * e
      g.userData.fine.dashSize = g.userData.fineLen * e
    })
    const fillK = smooth(clamp((intro - 0.32) / 0.5))
    for (const m of fills) m.opacity = fillK
    if (done && fillK >= 1) {
      drawing = false
      for (const { g } of groupList) {
        g.userData.ink.dashed = false
        g.userData.fine.dashed = false
      }
      for (const m of fills) {
        m.transparent = false
        m.opacity = 1
        m.needsUpdate = true
      }
    }
  }

  function updateTv(T) {
    if (!tvEl) tvEl = document.querySelector('.tv-screen')
    if (!tvEl) return false
    const leave = smooth(clamp((T - browseShot) / 0.85))
    const show = clamp((T - (tvShot - 0.75)) / 0.35) * (1 - leave)
    if (show <= 0) {
      if (tvState !== 'off') {
        tvState = 'off'
        tvEl.style.visibility = 'hidden'
        tvEl.classList.remove('is-open', 'is-on')
        tvEl.inert = true
      }
      return false
    }
    const e = smooth(clamp((T - (tvShot - 0.38)) / 0.34)) * (1 - leave)
    const viewport = [[0, 0], [width, 0], [width, height], [0, height]]
    for (let i = 0; i < 4; i += 1) {
      proj.copy(tv.corners[i]).project(camera)
      const x = (proj.x * 0.5 + 0.5) * width
      const y = (-proj.y * 0.5 + 0.5) * height
      tvQuad[i][0] = lerp(x, viewport[i][0], e)
      tvQuad[i][1] = lerp(y, viewport[i][1], e)
    }
    tvState = 'on'
    tvEl.style.visibility = 'visible'
    tvEl.style.opacity = String(show)
    tvEl.style.transform = e >= 0.999 ? 'none' : quadMatrix(width, height, tvQuad)
    tvEl.classList.add('is-on')
    const open = e > 0.85
    if (tvEl.classList.contains('is-open') !== open) {
      tvEl.classList.toggle('is-open', open)
      tvEl.inert = !open
    }
    return show >= 1 && e >= 0.999
  }

  const carState = {}
  const vanState = {}
  const chase = { pos: new THREE.Vector3(), look: new THREE.Vector3(), car: new THREE.Vector3(), k: 0, track: 0 }
  const outBack = (k) => (k <= 0 ? 0.001 : 1 + 2.2 * (k - 1) ** 3 + 1.2 * (k - 1) ** 2)

  function updateVoyage(T, time) {
    const span = (from, to) => smooth(clamp((T - from) / (to - from)))
    const back = span(exitShot - 0.15, hitchShot - 0.1)
    const tow = span(hitchShot + 0.12, arriveShot - 0.05)
    const car = carPose(back, tow, carState)
    const turn = carSteer(back, tow)
    rig.vehicle.position.set(car.x, car.y, car.z)
    rig.vehicle.rotation.set(car.pitch, car.yaw, 0)
    const pose = caravanPose(car, vanState)
    rig.caravan.position.set(pose.x, ROAD_Y, pose.z)
    rig.caravan.rotation.set(0, pose.yaw, 0)

    const van = rig.van
    for (const w of rig.carWheels) {
      w.spin.rotation.x = car.roll / 0.4
      w.steer.rotation.y = w.front ? (w.side < 0 ? turn.left : turn.right) : 0
    }
    for (const w of van.wheels) w.rotation.x = car.s / 0.34
    van.jockey.position.y = span(hitchShot - 0.3, hitchShot + 0.05) * 0.26

    const d = clamp((T - (arriveShot + 0.05)) / (siteShot - arriveShot - 0.12))
    const phase = (a, b) => smooth(clamp((d - a) / (b - a)))
    for (const s of van.steadies) s.pivot.rotation.x = (1 - phase(0, 0.2)) * s.dir * 1.45
    van.door.rotation.y = -phase(0.14, 0.34) * 1.75
    van.step.position.x = 0.59 + phase(0.2, 0.36) * 0.46
    for (const w of van.windows) w.pivot.rotation.z = w.side * phase(0.32, 0.5) * 0.5
    van.skylight.rotation.x = -phase(0.38, 0.55) * 0.5
    van.hatch.rotation.z = phase(0.46, 0.62) * 1.45
    van.drawers.forEach((dr, i) => { dr.pivot.position.x = dr.base + phase(0.58 + i * 0.04, 0.78 + i * 0.04) * dr.reach })

    const { cloth, hinge, slope, reach } = van.awning
    const awn = phase(0.26, 0.56)
    cloth.scale.x = 0.02 + awn * 0.98
    const ext = reach * cloth.scale.x
    const ex = hinge.x + ext * Math.cos(slope)
    const ey = hinge.y - ext * Math.sin(slope)
    const legK = phase(0.52, 0.7)
    const reveal = span(siteShot + 0.15, insideShot - 0.2)
    const cutY = reveal > 0 ? lerp(4.2, 0.52, reveal) : 50
    const awningUp = cutY > ey
    for (const leg of van.legs) {
      leg.pivot.visible = awn > 0.04 && awningUp
      leg.pivot.position.set(ex, ey, leg.z)
      leg.pivot.rotation.z = -(1 - legK) * Math.PI / 2
    }
    const glow = phase(0.82, 0.96)
    const [z0, z1] = [van.legs[0].z, van.legs[1].z]
    van.lights.forEach(({ bulb, t }, i) => {
      bulb.position.set(ex + 0.01, ey - 0.17 - Math.sin(t * Math.PI) * 0.14, lerp(z0, z1, t))
      bulb.scale.setScalar(awningUp ? Math.max(0.001, glow * (1 + Math.sin(time * 2.2 + i * 1.7) * 0.15)) : 0.001)
    })

    for (const item of rig.camp) item.pivot.scale.setScalar(outBack(clamp((d - 0.48 - item.delay * 0.6) / 0.2)))
    const flame = rig.site.userData.flame
    flame.scale.set(1, 0.85 + Math.sin(time * 9) * 0.12 + Math.sin(time * 13.7) * 0.06, 1)

    const { cut, cabin } = rig
    cut.local[0].constant = 0.99
    cut.local[1].constant = cutY
    rig.caravan.updateMatrixWorld(true)
    cut.planes.forEach((plane, i) => plane.copy(cut.local[i]).applyMatrix4(rig.caravan.matrixWorld))
    const fit = clamp((T - (siteShot + 0.35)) / (insideShot - siteShot - 0.35))
    for (const m of cabin.modules) m.pivot.scale.setScalar(outBack(clamp((fit - m.delay * 0.6) / 0.35)))
    const open = clamp((T - (insideShot + 0.15)) / (modulesShot - insideShot - 0.3))
    cabin.drawers.forEach((dr, i) => {
      const k = smooth(clamp((open - (i % 6) * 0.06) / 0.55))
      dr.pivot.position.x = dr.base + k * dr.reach
    })
    cabin.doors.forEach((door, i) => { door.rotation.z = smooth(clamp((open - 0.2 - i * 0.08) / 0.5)) * 1.25 })

    const follow = span(hitchShot + 0.1, hitchShot + 0.6) * (1 - span(arriveShot - 0.55, arriveShot - 0.05))
    chase.k = follow
    if (follow > 0) {
      const c = Math.cos(car.yaw)
      const sn = Math.sin(car.yaw)
      chase.pos.set(car.x + 10.5 * c + 1.6 * sn, ROAD_Y + 4.6, car.z - 10.5 * sn + 1.6 * c)
      chase.look.set(car.x + 2.8 * sn, ROAD_Y + 0.7, car.z + 2.8 * c)
    }
    chase.track = span(exitShot - 0.1, exitShot + 0.35) * (1 - span(hitchShot - 0.45, hitchShot - 0.05))
    chase.car.set(car.x, car.y + 0.9, car.z)
  }

  function render(now) {
    frame = requestAnimationFrame(render)
    if (!sceneState.active) return

    const time = (now - start) / 1000
    let intro = 1
    if (!sceneState.reduced) {
      const gate = ui.boot ? Infinity : ui.playAt || now
      if (now < gate) intro = 0
      else {
        if (!introStart) introStart = gate
        intro = clamp((now - introStart) / 3400)
      }
    }
    const introE = 1 - (1 - intro) ** 3
    if (drawing) updateIntro(intro)
    ground.opacity = introE
    for (const m of backdrop) m.opacity = introE

    smoothT = lerp(smoothT, sceneState.t, sceneState.reduced ? 1 : 0.075)
    const T = clamp(smoothT, 0, shots.length - 1)
    updateVoyage(T, time)
    const i0 = Math.min(Math.floor(T), shots.length - 2)
    const f = smooth(clamp(T - i0))
    const a = shots[i0]
    const b = shots[i0 + 1]

    const act = chapterIds.map((_, i) => smooth(clamp(1 - Math.abs(T - i) * 1.5)))
    const zoomK = smooth(clamp(T - outroShot))
    const heroK = smooth(clamp(1 - T * 1.6)) + act[outroShot] * 0.6 * (1 - zoomK)
    let focusLevel = 0
    let side = 0
    for (let i = 1; i <= CHAPTERS; i += 1) {
      focusLevel = Math.max(focusLevel, act[i])
      side += act[i] * (i % 2 ? 1 : -1)
    }

    shotPos(i0, tmpA).lerp(shotPos(i0 + 1, tmpB), f)
    if (chase.k > 0) tmpA.lerp(chase.pos, chase.k)
    tmpA.x += Math.sin(time * 0.12) * 0.9 * heroK
    tmpA.y += Math.sin(time * 0.17) * 0.25 * heroK
    tmpA.x += Math.sin(time * 0.45) * 0.05 * focusLevel
    tmpA.y += Math.sin(time * 0.63 + 1.3) * 0.035 * focusLevel
    pointer.sx = lerp(pointer.sx, pointer.x, 0.05)
    pointer.sy = lerp(pointer.sy, pointer.y, 0.05)
    tmpA.x += pointer.sx * (0.25 + heroK * 0.5) * (1 - zoomK)
    tmpA.y -= pointer.sy * (0.15 + heroK * 0.3) * (1 - zoomK)
    tmpA.lerp(tmpB.set(...shots[0].pos).multiplyScalar(1.35), 1 - introE)
    pos.lerp(tmpA, 0.12)

    tmpA.set(...a.look).lerp(tmpB.set(...b.look), f)
    if (chase.track > 0) tmpA.lerp(chase.car, chase.track * 0.6)
    if (chase.k > 0) tmpA.lerp(chase.look, chase.k)
    look.lerp(tmpA, 0.12)

    const aspect = width / height
    const boost = aspect < 1.15 ? 1 + (1.15 - aspect) * 0.75 * (1 - zoomK) : 1
    fov = lerp(fov, lerp(a.fov, b.fov, f) * boost, 0.1)
    camera.fov = fov
    camera.position.copy(pos)
    camera.lookAt(look)

    const wide = aspect > 1.1
    shift = lerp(shift, wide ? side * 0.17 : 0, 0.08)
    lift = lerp(lift, wide ? 0 : focusLevel * 0.2, 0.08)
    if (Math.abs(shift) > 0.001 || lift > 0.001) camera.setViewOffset(width, height, -shift * width, lift * height, width, height)
    else camera.clearViewOffset()
    camera.updateProjectionMatrix()

    for (const name of Object.keys(groups)) {
      let w = 0
      for (let i = 1; i <= CHAPTERS; i += 1) {
        if (focusMap[chapterIds[i]].includes(name)) w = Math.max(w, act[i])
      }
      focusWeights[name] = w
    }

    for (const { name, g } of groupList) {
      const w = focusWeights[name]
      const base = name === 'shell' ? 1 - focusLevel * 0.4 : 1 - focusLevel * (1 - w) * 0.74
      g.userData.ink.opacity = base
      g.userData.fine.opacity = base * 0.95
      g.userData.ink.linewidth = g.userData.baseWidth * (1 + w * focusLevel * 0.35)
    }

    for (const m of movers) {
      let k = 0
      for (const id of m.chapters) k = Math.max(k, act[shotIndex[id]] ?? 0)
      m.value = lerp(m.value, sceneState.reduced ? k : smooth(clamp(k * 1.25)), 0.08)
      m.apply(m.pivot, m.value)
    }

    const ambientTime = sceneState.reduced ? 12 : time
    for (const a of ambient) a.update(a.pivot, ambientTime)

    bulbs.forEach((bulb, i) => {
      const s = 1 + Math.sin(time * 2.2 + i * 1.7) * 0.18
      bulb.scale.setScalar(s * smooth(clamp((intro - 0.6) / 0.4)))
    })

    const on = smooth(clamp((T - (outroShot - 0.4)) / 0.6)) * (1 - smooth(clamp((T - browseShot) / 0.8)))
    const flicker = on > 0 && on < 1 ? 0.96 + Math.sin(time * 40) * 0.04 : 1
    tv.material.color.setScalar(flicker)

    const covered = updateTv(T)
    if (!covered) renderer.render(scene, camera)

    let cardRect = null
    let lead = 0
    let leadAct = 0
    for (let i = 1; i <= CHAPTERS; i += 1) if (act[i] > leadAct) { leadAct = act[i]; lead = i }
    if (lead) {
      if (!cards) cards = document.querySelectorAll('.chapter-card')
      const r = cards[lead - 1]?.getBoundingClientRect()
      if (r) cardRect = { l: r.left - 18, r: r.right + 18, t: r.top - 18, b: r.bottom + 18 }
    }

    const placed = []
    pinList.forEach((pin, i) => {
      const el = pinEls.value[i]
      if (!el) return
      let k = clamp((act[pin.index] - 0.55 - pin.j * 0.07) / 0.3)
      if (k > 0.001) {
        proj.set(...pin.at).project(camera)
        const x = (proj.x * 0.5 + 0.5) * width
        const y = (-proj.y * 0.5 + 0.5) * height
        const w = (el.lastElementChild?.offsetWidth || 160) + 40
        const box = (fl) => (fl ? { l: x - w, r: x + 12, t: y - 14, b: y + 14 } : { l: x - 12, r: x + w, t: y - 14, b: y + 14 })
        const blocked = (b) => (cardRect && overlaps(b, cardRect)) || placed.some((p) => overlaps(b, p))
        let flip = x + w > width
        if (blocked(box(flip))) {
          if (!flip && x - w > 0 && !blocked(box(true))) flip = true
          else k = 0
        }
        if (k > 0.001) {
          placed.push(box(flip))
          el.classList.toggle('is-flip', flip)
          el.style.opacity = String(k)
          el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) scale(${(0.85 + k * 0.15).toFixed(3)})`
          return
        }
      }
      if (el.style.opacity !== '0') el.style.opacity = '0'
    })
  }

  frame = requestAnimationFrame(render)
  emit('ready')

  disposeFns.push(() => {
    root.traverse((o) => {
      o.geometry?.dispose()
      if (o.material && !Array.isArray(o.material)) {
        o.material.map?.dispose()
        o.material.dispose()
      }
    })
    renderer.dispose()
  })
})

onBeforeUnmount(() => {
  cancelAnimationFrame(frame)
  disposeFns.forEach((fn) => fn())
  disposeFns = []
})
</script>

<template>
  <div class="scene" aria-hidden="true">
    <canvas ref="canvas" class="scene-canvas" />
    <div class="scene-pins">
      <div v-for="(pin, i) in pinList" :key="`${pin.index}-${i}`" ref="pinEls" class="scene-pin" style="opacity: 0">
        <span class="scene-pin-dot" />
        <span class="scene-pin-label">{{ pin.label }}</span>
      </div>
    </div>
  </div>
</template>
