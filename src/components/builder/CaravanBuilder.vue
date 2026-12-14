<script setup>
import { computed, onActivated, onBeforeUnmount, onDeactivated, onMounted, reactive, ref, watch } from 'vue'
import * as THREE from 'three'
import { PhCheck } from '@phosphor-icons/vue'

import Stepper from './Stepper.vue'
import { caravanLayouts, caravanModules, plural } from '../../data/builder.js'
import { createCaravanStudio } from '../../scene/caravanStudio.js'
import { sceneState } from '../../scene/store.js'

const props = defineProps({
  request: { type: Object, default: null },
})
const emit = defineEmits(['change'])

const STORE = 'hex-builder-caravan'
const canvas = ref(null)
const failed = ref(false)
const layoutId = ref('expedition')
const focusId = ref('')
const view = ref('out')

const state = reactive({
  awning: true,
  drawers: 4,
  molle: 2,
  table: true,
  boxes: 2,
  rack: true,
  spare: true,
  ladder: true,
  hooks: true,
  inKitchen: true,
  inDrawers: 6,
  inMolle: true,
  inLockers: 3,
  inTable: true,
  inBed: 2,
  inSofa: 2,
  inCases: true,
})

const visibleModules = computed(() => caravanModules.filter((mod) => mod.where === view.value))

function sanitize(raw) {
  if (!raw || typeof raw !== 'object' || !('awning' in raw)) return null
  const fallback = caravanLayouts[0].state
  const out = {}
  for (const mod of caravanModules) {
    const value = Object.prototype.hasOwnProperty.call(raw, mod.key) ? raw[mod.key] : fallback[mod.key]
    if (mod.max) out[mod.key] = Math.min(mod.max, Math.max(0, value | 0))
    else out[mod.key] = !!value
  }
  if (!out.inKitchen) out.inDrawers = 0
  return out
}

function matches(id) {
  const layout = caravanLayouts.find((item) => item.id === id)
  return !!layout && caravanModules.every((mod) => state[mod.key] === layout.state[mod.key])
}

function applyLayout(id) {
  const layout = caravanLayouts.find((item) => item.id === id)
  if (!layout) return
  Object.assign(state, sanitize(layout.state))
  layoutId.value = id
}

function restore() {
  try {
    const saved = sanitize(JSON.parse(localStorage.getItem(STORE)))
    if (!saved) return applyLayout('expedition')
    Object.assign(state, saved)
    layoutId.value = caravanLayouts.find((item) => matches(item.id))?.id || 'custom'
  } catch {
    applyLayout('expedition')
  }
}

const on = (mod) => (mod.max ? state[mod.key] > 0 : !!state[mod.key])
const blocked = (mod) => !!(mod.needs && !state[mod.needs])

function toggle(mod) {
  if (blocked(mod)) return
  if (mod.max) state[mod.key] = state[mod.key] > 0 ? 0 : mod.max
  else state[mod.key] = !state[mod.key]
  if (mod.key === 'inKitchen' && !state.inKitchen) state.inDrawers = 0
  if (mod.key === 'inKitchen' && state.inKitchen && !state.inDrawers) state.inDrawers = 4
  layoutId.value = caravanLayouts.find((item) => matches(item.id))?.id || 'custom'
}

function setView(next) {
  if (view.value === next) return
  view.value = next
  focusId.value = ''
  glide = true
}

let studio
let renderer
let frame = 0
let running = false
let scheduled = false
let resizeObserver
let loop = () => {}
const clocks = []
const look = new THREE.Vector3(0.3, 1.35, 3.3)
const goal = new THREE.Vector3()
const home = new THREE.Vector3(0.3, 1.35, 3.3)
let yaw = 0.42
let pitch = 0.3
let dist = 7.1
let glide = false
let dragging = false
const cameras = {
  out: { look: new THREE.Vector3(0.3, 1.35, 3.3), yaw: 0.42, pitch: 0.3, dist: 7.1 },
  in: { look: new THREE.Vector3(0.05, 1.15, 3.45), yaw: 0.1, pitch: 0.24, dist: 5.7 },
}
let pointerX = 0
let pointerY = 0
let born = 0

const outBack = (t) => {
  const c = 1.70158
  return 1 + (c + 1) * (t - 1) ** 3 + c * (t - 1) ** 2
}

function bind(group, read, delay, id) {
  clocks.push({ group, read, delay, id, v: 0, prev: 0 })
}

function boot() {
  try {
    renderer = new THREE.WebGLRenderer({ canvas: canvas.value, antialias: true, alpha: true })
  } catch {
    failed.value = true
    return
  }
  try {
  renderer.setClearColor(0x000000, 0)
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))

  const scene = new THREE.Scene()
  scene.add(new THREE.HemisphereLight(0xffffff, 0xd9deef, 2.4))
  const sun = new THREE.DirectionalLight(0xffffff, 1.35)
  sun.position.set(4, 8, 6)
  scene.add(sun)

  studio = createCaravanStudio()
  scene.add(studio.root)
  const { parts } = studio
  const groupOf = (name) => (parts[name]?.isObject3D ? parts[name] : null)
  const listOf = (name) => (Array.isArray(parts[name]) ? parts[name] : [])
  if (groupOf('awning')) bind(groupOf('awning'), () => (state.awning ? 1 : 0), 0.05, 'awning')
  if (groupOf('table')) bind(groupOf('table'), () => (state.table ? 1 : 0), 0.12, 'table')
  if (groupOf('rack')) bind(groupOf('rack'), () => (state.rack ? 1 : 0), 0.16, 'rack')
  if (groupOf('spare')) bind(groupOf('spare'), () => (state.spare ? 1 : 0), 0.2, 'spare')
  if (groupOf('ladder')) bind(groupOf('ladder'), () => (state.ladder ? 1 : 0), 0.24, 'ladder')
  if (groupOf('hooks')) bind(groupOf('hooks'), () => (state.hooks ? 1 : 0), 0.28, 'hooks')
  if (groupOf('drawerBox')) bind(groupOf('drawerBox'), () => (state.drawers > 0 ? 1 : 0), 0.06, 'drawers')
  listOf('drawers').forEach((group, i) => bind(group, () => (state.drawers > i ? 1 : 0), 0.08 + i * 0.04, 'drawers'))
  listOf('molle').forEach((group, i) => bind(group, () => (state.molle > i ? 1 : 0), 0.14 + i * 0.05, 'molle'))
  listOf('boxes').forEach((group, i) => bind(group, () => (state.boxes > i ? 1 : 0), 0.18 + i * 0.05, 'boxes'))
  if (groupOf('inKitchen')) bind(groupOf('inKitchen'), () => (state.inKitchen ? 1 : 0), 0.08, 'inKitchen')
  if (groupOf('inMolle')) bind(groupOf('inMolle'), () => (state.inMolle ? 1 : 0), 0.14, 'inMolle')
  if (groupOf('inTable')) bind(groupOf('inTable'), () => (state.inTable ? 1 : 0), 0.18, 'inTable')
  if (groupOf('inCases')) bind(groupOf('inCases'), () => (state.inCases ? 1 : 0), 0.22, 'inCases')
  listOf('inDrawers').forEach((group, i) => bind(group, () => (state.inKitchen && state.inDrawers > i ? 1 : 0), 0.1 + i * 0.03, 'inDrawers'))
  listOf('inLockers').forEach((group, i) => bind(group, () => (state.inLockers > i ? 1 : 0), 0.16 + i * 0.04, 'inLockers'))
  listOf('inBed').forEach((group, i) => bind(group, () => (state.inBed > i ? 1 : 0), 0.18 + i * 0.04, 'inBed'))
  listOf('inSofa').forEach((group, i) => bind(group, () => (state.inSofa > i ? 1 : 0), 0.14 + i * 0.04, 'inSofa'))

  const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 40)
  const reduced = sceneState.reduced

  const resize = () => {
    const width = canvas.value.clientWidth
    const height = canvas.value.clientHeight
    if (!width || !height) return
    renderer.setSize(width, height, false)
    camera.aspect = width / height
    camera.updateProjectionMatrix()
    for (const material of studio.lineMats) material.resolution.set(width, height)
  }
  resize()
  resizeObserver = new ResizeObserver(resize)
  resizeObserver.observe(canvas.value)

  const onDown = (event) => {
    dragging = true
    pointerX = event.clientX
    pointerY = event.clientY
    canvas.value.setPointerCapture(event.pointerId)
  }
  const onMove = (event) => {
    if (!dragging) return
    yaw = Math.max(-0.85, Math.min(0.85, yaw + (event.clientX - pointerX) * 0.005))
    pitch = Math.max(0.16, Math.min(0.62, pitch + (pointerY - event.clientY) * 0.004))
    pointerX = event.clientX
    pointerY = event.clientY
  }
  const onUp = () => {
    dragging = false
  }
  canvas.value.addEventListener('pointerdown', onDown)
  canvas.value.addEventListener('pointermove', onMove)
  canvas.value.addEventListener('pointerup', onUp)
  canvas.value.addEventListener('pointercancel', onUp)

  born = performance.now()
  loop = (now) => {
    scheduled = false
    if (!running) return
    scheduled = true
    frame = requestAnimationFrame(loop)
    if (studio?.exterior) studio.exterior.visible = view.value !== 'in'
    if (studio?.interior) studio.interior.visible = view.value === 'in'
    const cam = cameras[view.value]
    if (dragging) glide = false
    if (glide && !dragging) {
      yaw += (cam.yaw - yaw) * 0.16
      pitch += (cam.pitch - pitch) * 0.16
      dist += (cam.dist - dist) * 0.16
      home.copy(cam.look)
      if (Math.abs(cam.yaw - yaw) < 0.02 && Math.abs(cam.pitch - pitch) < 0.02) glide = false
    }
    const time = (now - born) / 1000
    for (const clock of clocks) {
      const target = time > clock.delay || reduced ? clock.read() : 0
      clock.prev = clock.v
      clock.v += (target - clock.v) * (reduced ? 1 : 0.16)
      if (Math.abs(clock.v - target) < 0.001) clock.v = target
      const rising = clock.v >= clock.prev - 0.0001
      const scale = clock.v < 0.001 ? 0.001 : rising && !reduced ? outBack(Math.min(1, clock.v)) : clock.v
      if (!clock.group) continue
      const pulse = focusId.value === clock.id && clock.v > 0.85 ? 1 + Math.sin(time * 4) * 0.03 : 1
      clock.group.visible = clock.v > 0.04
      clock.group.scale.setScalar(Math.max(0.001, scale * pulse))
    }
    goal.copy(home)
    if (!dragging && focusId.value && studio.focus[focusId.value]) goal.lerp(studio.focus[focusId.value], 0.42)
    look.lerp(goal, reduced ? 1 : 0.08)
    const cp = Math.cos(pitch)
    camera.position.set(
      look.x + Math.cos(yaw) * cp * dist,
      look.y + Math.sin(pitch) * dist,
      look.z + Math.sin(yaw) * cp * dist,
    )
    camera.lookAt(look)
    renderer.render(scene, camera)
  }
  running = true
  scheduled = true
  frame = requestAnimationFrame(loop)

  studio.unbind = () => {
    canvas.value?.removeEventListener('pointerdown', onDown)
    canvas.value?.removeEventListener('pointermove', onMove)
    canvas.value?.removeEventListener('pointerup', onUp)
    canvas.value?.removeEventListener('pointercancel', onUp)
  }
  } catch (error) {
    console.error(error)
    failed.value = true
  }
}

if (props.request?.layout) applyLayout(props.request.layout)
else restore()

onMounted(() => {
  boot()
})

function leaveFocus(event, id) {
  if (event.currentTarget.contains(event.relatedTarget)) return
  if (focusId.value === id) focusId.value = ''
}

onActivated(() => {
  running = true
  if (!scheduled && renderer) {
    scheduled = true
    frame = requestAnimationFrame(loop)
  }
})

onDeactivated(() => {
  running = false
})

onBeforeUnmount(() => {
  running = false
  cancelAnimationFrame(frame)
  resizeObserver?.disconnect()
  studio?.unbind?.()
  studio?.dispose()
  renderer?.dispose()
})

watch(
  () => props.request?.token,
  () => {
    if (props.request?.layout) applyLayout(props.request.layout)
  },
)

watch(
  state,
  () => {
    layoutId.value = caravanLayouts.find((item) => matches(item.id))?.id || 'custom'
    const layout = caravanLayouts.find((item) => item.id === layoutId.value)
    const picked = caravanModules.filter((mod) => on(mod) && !blocked(mod))
    const list = picked.map((mod) => ({
      title: mod.title,
      n: mod.max ? state[mod.key] : 1,
      product: mod.product,
    }))
    const join = (items) => items.filter(Boolean).join(', ') || 'none'
    const rows = [
      ['Set', layout?.title || 'Custom set'],
      ['Side', join([state.awning ? 'awning' : '', state.drawers ? `storage chest, ${state.drawers} ${plural(state.drawers, ['drawer', 'drawers', 'drawers'])}` : '', state.table ? 'magnetic table' : ''])],
      ['Wall', join([state.molle ? `${state.molle} ${plural(state.molle, ['MOLLE panel', 'MOLLE panels', 'MOLLE panels'])}` : '', state.hooks ? 'hooks' : ''])],
      ['Roof', join([state.rack ? 'roof rack' : '', state.boxes ? `${state.boxes} ${plural(state.boxes, ['box', 'boxes', 'boxes'])}` : ''])],
      ['Rear', join([state.spare ? 'spare wheel' : '', state.ladder ? 'ladder' : ''])],
      ['Cabin', join([
        state.inKitchen ? `kitchen, ${state.inDrawers} ${plural(state.inDrawers, ['drawer', 'drawers', 'drawers'])}` : '',
        state.inMolle ? 'MOLLE' : '',
        state.inLockers ? `${state.inLockers} ${plural(state.inLockers, ['locker', 'lockers', 'lockers'])}` : '',
        state.inTable ? 'table' : '',
        state.inBed ? `${state.inBed} ${plural(state.inBed, ['drawer', 'drawers', 'drawers'])} under the bed` : '',
        state.inSofa ? `${state.inSofa} ${plural(state.inSofa, ['drawer', 'drawers', 'drawers'])} in the sofa` : '',
        state.inCases ? 'cases' : '',
      ])],
    ]
    emit('change', {
      title: 'Caravan',
      rows,
      list,
      ready: picked.length > 0,
      missing: 'Enable at least one module',
      text: ['Configurator: caravan', ...rows.map(([key, value]) => `${key}: ${value}`), `Modules: ${list.map((item) => `${item.title} — ${item.n} pcs`).join(', ')}`].join('\n'),
    })
    try {
      localStorage.setItem(STORE, JSON.stringify({ ...state }))
    } catch {}
  },
  { deep: true, immediate: true },
)
</script>

<template>
  <div class="bld-body">
    <div class="van-stage">
      <canvas v-show="!failed" ref="canvas" :aria-label="view === 'in' ? 'Caravan cabin. Drag to rotate.' : 'Caravan exterior. Drag to rotate.'" />
      <div class="van-views" role="tablist" aria-label="Where to look">
        <button type="button" role="tab" :aria-selected="view === 'out'" :class="{ 'is-on': view === 'out' }" @click="setView('out')">Outside</button>
        <button type="button" role="tab" :aria-selected="view === 'in'" :class="{ 'is-on': view === 'in' }" @click="setView('in')">Inside</button>
      </div>
      <p v-if="failed" class="van-fail">3D preview is not available in this browser. The modules below will still be included in your request.</p>
      <p v-else class="van-hint">{{ view === 'in' ? 'Cabin opened up. Drag to look around' : 'Drag to rotate the caravan' }}</p>
    </div>

    <div class="bld-field">
      <p class="bld-q">Ready-made set <small>— or build your own</small></p>
      <div class="chip-row">
        <button
          v-for="layout in caravanLayouts"
          :key="layout.id"
          type="button"
          class="chip chip-btn"
          :class="{ 'chip-solid': layoutId === layout.id }"
          @click="applyLayout(layout.id)"
        >
          {{ layout.title }}
        </button>
      </div>
    </div>

    <div class="bld-field">
      <p class="bld-q">{{ view === 'in' ? 'What to put in the cabin' : 'What to mount outside' }}</p>
      <div class="van-modules">
        <article
          v-for="mod in visibleModules"
          :key="mod.id"
          class="van-mod"
          :class="{ 'is-on': on(mod) && !blocked(mod), 'is-dim': blocked(mod), 'is-focus': focusId === mod.id }"
          @mouseenter="focusId = mod.id"
          @mouseleave="focusId = focusId === mod.id ? '' : focusId"
          @focusin="focusId = mod.id"
          @focusout="leaveFocus($event, mod.id)"
        >
          <button
            type="button"
            class="van-mod-hit"
            role="switch"
            :aria-checked="on(mod) && !blocked(mod)"
            :disabled="blocked(mod)"
            @click="toggle(mod)"
          >
            <i class="van-tick" aria-hidden="true"><PhCheck :size="12" weight="bold" /></i>
            <span>
              <strong>{{ mod.title }}</strong>
              <small>{{ blocked(mod) ? 'Enable the kitchen unit first' : mod.hint }}</small>
            </span>
          </button>
          <div v-if="mod.max && on(mod) && !blocked(mod)" class="van-mod-count">
            <Stepper v-model="state[mod.key]" :min="1" :max="mod.max" :label="mod.title">
              {{ state[mod.key] }} {{ plural(state[mod.key], mod.unit) }}
            </Stepper>
          </div>
        </article>
      </div>
      <p class="bld-hint">{{ view === 'in' ? 'The sofas and bed stay. The kitchen, drawers, table and lockers go into the cabin — sized to your caravan.' : 'The body, door and wheels stay. What changes is what mounts on the outside.' }}</p>
    </div>
  </div>
</template>
