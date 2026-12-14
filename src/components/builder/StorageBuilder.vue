<script setup>
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { PhPlus, PhTrash, PhX } from '@phosphor-icons/vue'

import ModuleArt from '../ModuleArt.vue'
import Stepper from './Stepper.vue'
import { CELL_MM, finishes, fmt, limits, modules, mounts, plural, templates } from '../../data/builder.js'

const props = defineProps({
  request: { type: Object, default: null },
})
const emit = defineEmits(['change'])

const STORE = 'hex-builder-storage'

const cols = ref(4)
const rows = ref(3)
const mount = ref('wall')
const finish = ref('steel')
const scene = ref('garage')
const items = ref([])
const picker = ref(null)

let uid = 0

const moduleList = Object.entries(modules).map(([type, m]) => ({ type, ...m }))
const at = (x, y) => `${x},${y}`

const cells = computed(() => {
  const out = []
  for (let y = 0; y < rows.value; y++) for (let x = 0; x < cols.value; x++) out.push({ x, y, key: at(x, y) })
  return out
})

function taken(skip) {
  const set = new Set()
  for (const it of items.value) {
    if (it.id === skip) continue
    const m = modules[it.type]
    for (let dx = 0; dx < m.w; dx++) for (let dy = 0; dy < m.h; dy++) set.add(at(it.x + dx, it.y + dy))
  }
  return set
}

function fits(type, x, y, skip) {
  const m = modules[type]
  if (x < 0 || y < 0 || x + m.w > cols.value || y + m.h > rows.value) return false
  const set = taken(skip)
  for (let dx = 0; dx < m.w; dx++) for (let dy = 0; dy < m.h; dy++) if (set.has(at(x + dx, y + dy))) return false
  return true
}

function add(type, x, y) {
  items.value.push({ id: ++uid, type, x, y })
}

function applyTemplate(id) {
  const t = templates.find((x) => x.id === id)
  if (!t) return
  scene.value = t.id
  cols.value = t.cols
  rows.value = t.rows
  mount.value = t.mount
  finish.value = t.finish
  picker.value = null
  items.value = []
  for (const [type, x, y] of t.items) add(type, x, y)
}

function prune() {
  const inside = (it) => it.x + modules[it.type].w <= cols.value && it.y + modules[it.type].h <= rows.value
  const out = items.value.filter((it) => !inside(it))
  items.value = items.value.filter(inside)
  for (const it of out) {
    const spot = cells.value.find((c) => fits(it.type, c.x, c.y))
    if (spot) add(it.type, spot.x, spot.y)
  }
  if (picker.value?.cell && (picker.value.cell.x >= cols.value || picker.value.cell.y >= rows.value)) picker.value = null
}

watch([cols, rows], prune)

/* picker */

const current = computed(() => (picker.value?.id ? items.value.find((i) => i.id === picker.value.id) : null))

function spotFor(type) {
  const p = picker.value
  if (!p) return null
  const base = current.value ? { x: current.value.x, y: current.value.y } : p.cell
  if (!base) return null
  const m = modules[type]
  const tries = [[base.x, base.y], [base.x - m.w + 1, base.y], [base.x, base.y - m.h + 1], [base.x - m.w + 1, base.y - m.h + 1]]
  const spot = tries.find(([x, y]) => fits(type, x, y, current.value?.id))
  return spot ? { x: spot[0], y: spot[1] } : null
}

function needs(m) {
  return m.w > 1 ? 'Needs 2 free cells side by side' : 'Needs 2 free cells stacked'
}

function openCell(x, y) {
  const same = picker.value?.cell && picker.value.cell.x === x && picker.value.cell.y === y
  picker.value = same ? null : { cell: { x, y } }
}

function openItem(id) {
  picker.value = picker.value?.id === id ? null : { id }
}

function choose(type) {
  const spot = spotFor(type)
  if (!spot) return
  if (current.value) {
    Object.assign(current.value, { type, x: spot.x, y: spot.y })
  } else {
    add(type, spot.x, spot.y)
  }
  picker.value = null
}

function removeCurrent() {
  if (!current.value) return
  items.value = items.value.filter((i) => i.id !== current.value.id)
  picker.value = null
}

function clearAll() {
  items.value = []
  picker.value = null
}

function onKey(e) {
  if (e.key === 'Escape') picker.value = null
}

const place = (it) => {
  const m = modules[it.type]
  return { gridColumn: `${it.x + 1} / span ${m.w}`, gridRow: `${it.y + 1} / span ${m.h}` }
}

/* summary */

const widthMm = computed(() => cols.value * CELL_MM)
const heightMm = computed(() => rows.value * CELL_MM)

const counts = computed(() => {
  const map = new Map()
  for (const it of items.value) map.set(it.type, (map.get(it.type) || 0) + 1)
  return moduleList.filter((m) => map.has(m.type)).map((m) => ({ ...m, n: map.get(m.type) }))
})

const free = computed(() => cols.value * rows.value - items.value.reduce((s, it) => s + modules[it.type].w * modules[it.type].h, 0))

watch(
  [cols, rows, mount, finish, scene, items],
  () => {
    const sceneTitle = templates.find((t) => t.id === scene.value)?.title
    const mountTitle = mounts.find((m) => m.id === mount.value).title
    const finishTitle = finishes.find((f) => f.id === finish.value).title
    const size = `≈ ${fmt(widthMm.value)} × ${fmt(heightMm.value)} mm`
    const list = counts.value.map((c) => ({ title: c.title, n: c.n, product: c.product }))
    const rowsOut = [
      ['Where', sceneTitle || '—'],
      ['Size', size],
      ['Mounting', mountTitle],
      ['Colour', finishTitle],
    ]
    emit('change', {
      title: 'Storage system',
      rows: rowsOut,
      list,
      ready: items.value.length > 0,
      missing: 'Add at least one module to the layout',
      text: [
        'Configurator: storage system',
        ...rowsOut.map(([k, v]) => `${k}: ${v}`),
        `Modules: ${list.map((l) => `${l.title} — ${l.n} pcs`).join(', ')}`,
      ].join('\n'),
    })
    try {
      localStorage.setItem(
        STORE,
        JSON.stringify({ c: cols.value, r: rows.value, m: mount.value, f: finish.value, s: scene.value, i: items.value.map((it) => [it.type, it.x, it.y]) }),
      )
    } catch {}
  },
  { deep: true },
)

function restore() {
  try {
    const d = JSON.parse(localStorage.getItem(STORE))
    if (d && Array.isArray(d.i)) {
      const clamp = (v, [lo, hi]) => Math.min(hi, Math.max(lo, v | 0))
      cols.value = clamp(d.c, limits.cols)
      rows.value = clamp(d.r, limits.rows)
      mount.value = mounts.some((m) => m.id === d.m) ? d.m : 'wall'
      finish.value = finishes.some((f) => f.id === d.f) ? d.f : 'steel'
      scene.value = templates.some((t) => t.id === d.s) ? d.s : null
      items.value = []
      for (const [type, x, y] of d.i) if (modules[type] && fits(type, x, y)) add(type, x, y)
      return
    }
  } catch {}
  applyTemplate('garage')
}

watch(() => props.request, (r) => r?.scene && applyTemplate(r.scene))

onMounted(() => {
  restore()
  if (props.request?.scene) applyTemplate(props.request.scene)
  window.addEventListener('keydown', onKey)
})

onBeforeUnmount(() => window.removeEventListener('keydown', onKey))
</script>

<template>
  <div class="bld-body">
    <div class="bld-field">
      <p class="bld-q">Where will it stand?</p>
      <div class="chip-row">
        <button
          v-for="t in templates"
          :key="t.id"
          type="button"
          class="chip chip-btn"
          :class="{ 'chip-solid': scene === t.id }"
          @click="applyTemplate(t.id)"
        >
          {{ t.title }}
        </button>
      </div>
      <p v-if="scene" class="bld-tip">We have put together an example for “{{ templates.find((t) => t.id === scene).title }}” — change it however you like.</p>
    </div>

    <div class="bld-fields">
      <div class="bld-field">
        <p class="bld-q">Size</p>
        <div class="bld-size">
          <span>Width</span>
          <Stepper v-model="cols" :min="limits.cols[0]" :max="limits.cols[1]" label="Width">
            {{ cols }} {{ plural(cols, ['section', 'sections', 'sections']) }}
          </Stepper>
          <small>≈ {{ fmt(widthMm) }} mm</small>
        </div>
        <div class="bld-size">
          <span>Height</span>
          <Stepper v-model="rows" :min="limits.rows[0]" :max="limits.rows[1]" label="Height">
            {{ rows }} {{ plural(rows, ['row', 'rows', 'rows']) }}
          </Stepper>
          <small>≈ {{ fmt(heightMm) }} mm</small>
        </div>
      </div>

      <div class="bld-field">
        <p class="bld-q">How it mounts</p>
        <div class="bld-seg" role="radiogroup" aria-label="Mounting">
          <button
            v-for="m in mounts"
            :key="m.id"
            type="button"
            role="radio"
            :aria-checked="mount === m.id"
            :class="{ 'is-on': mount === m.id }"
            @click="mount = m.id"
          >
            {{ m.title }}
          </button>
        </div>
        <p class="bld-q bld-q-gap">Colour</p>
        <div class="bld-swatches" role="radiogroup" aria-label="Colour">
          <button
            v-for="f in finishes"
            :key="f.id"
            type="button"
            role="radio"
            class="bld-swatch-btn"
            :aria-checked="finish === f.id"
            :class="{ 'is-on': finish === f.id }"
            @click="finish = f.id"
          >
            <i class="bld-swatch" :style="{ '--swatch': f.swatch }" />
            {{ f.title }}
          </button>
        </div>
      </div>
    </div>

    <div class="bld-field">
      <div class="bld-q-row">
        <p class="bld-q">Contents</p>
        <button v-if="items.length" type="button" class="link" @click="clearAll">Clear layout</button>
      </div>
      <p class="bld-how">
        <span><b>+</b> Click an empty cell to add a drawer, shelf or another module</span>
        <span><b>✎</b> Click a module to replace or remove it</span>
      </p>

      <div class="bld-canvas" :class="[`mount-${mount}`, `finish-${finish}`]">
        <div class="bld-rig" :style="{ '--cols': cols, '--rows': rows }">
          <div class="bld-frame">
            <div class="bld-grid">
              <button
                v-for="c in cells"
                :key="c.key"
                type="button"
                class="bld-cell"
                :class="{ 'is-picked': picker?.cell && picker.cell.x === c.x && picker.cell.y === c.y }"
                :style="{ gridColumn: c.x + 1, gridRow: c.y + 1 }"
                :aria-label="`Add module: section ${c.x + 1}, row ${c.y + 1}`"
                @click="openCell(c.x, c.y)"
              >
                <PhPlus :size="18" weight="bold" />
              </button>

              <button
                v-for="it in items"
                :key="it.id"
                type="button"
                class="bld-item"
                :class="{ 'is-active': picker?.id === it.id }"
                :style="place(it)"
                :aria-label="`${modules[it.type].title} — replace or remove`"
                @click="openItem(it.id)"
              >
                <ModuleArt :type="it.type" :w="modules[it.type].w" :h="modules[it.type].h" />
                <span class="bld-item-name">{{ modules[it.type].title }}</span>
              </button>
            </div>
          </div>
          <div class="bld-dim bld-dim-x"><span>≈ {{ fmt(widthMm) }} mm</span></div>
          <div class="bld-dim bld-dim-y"><span>≈ {{ fmt(heightMm) }} mm</span></div>
        </div>
      </div>

      <Transition name="bld-pop">
        <div v-if="picker" :key="picker.id || `${picker.cell.x}-${picker.cell.y}`" class="bld-picker">
          <div class="bld-picker-head">
            <div>
              <strong v-if="current">{{ modules[current.type].title }}</strong>
              <strong v-else>What goes in this cell?</strong>
              <span>{{ current ? 'Choose a replacement or remove the module' : `Section ${picker.cell.x + 1}, row ${picker.cell.y + 1}` }}</span>
            </div>
            <button v-if="current" type="button" class="btn btn-ghost btn-sm" @click="removeCurrent">
              <PhTrash :size="16" weight="bold" />
              Remove
            </button>
            <button type="button" class="bld-close" aria-label="Close" @click="picker = null">
              <PhX :size="18" weight="bold" />
            </button>
          </div>
          <div class="bld-options">
            <button
              v-for="m in moduleList"
              :key="m.type"
              type="button"
              class="bld-option"
              :class="{ 'is-current': current?.type === m.type }"
              :disabled="!spotFor(m.type) || current?.type === m.type"
              @click="choose(m.type)"
            >
              <span class="bld-option-art" :class="`finish-${finish}`">
                <span :style="{ width: `${(48 * m.w) / Math.max(m.w, m.h)}px`, height: `${(48 * m.h) / Math.max(m.w, m.h)}px` }">
                  <ModuleArt :type="m.type" :w="m.w" :h="m.h" />
                </span>
              </span>
              <strong>{{ m.title }}</strong>
              <small v-if="current?.type === m.type">Currently installed</small>
              <small v-else-if="!spotFor(m.type)">{{ needs(m) }}</small>
              <small v-else>{{ m.hint }}{{ m.w * m.h > 1 ? ' · takes up 2 cells' : '' }}</small>
            </button>
          </div>
        </div>
      </Transition>

      <p v-if="!picker" class="bld-hint">
        One cell ≈ {{ CELL_MM }} × {{ CELL_MM }} mm.
        {{ free ? `Free: ${free} ${plural(free, ['cell', 'cells', 'cells'])}.` : 'All cells are filled.' }}
        An engineer will fit the exact dimensions to your space.
      </p>
    </div>
  </div>
</template>
