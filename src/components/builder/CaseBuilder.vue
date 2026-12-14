<script setup>
import { computed, reactive, watch } from 'vue'
import { PhCheck } from '@phosphor-icons/vue'

import Stepper from './Stepper.vue'
import { caseContents, caseOptions, caseSizes, caseTypes, fmt, foams } from '../../data/builder.js'

const emit = defineEmits(['change'])

const STORE = 'hex-builder-case'
const DIM = [100, 1500]

const state = reactive({
  type: 'plastic',
  contents: [],
  note: '',
  size: 'm',
  dims: [550, 420, 200],
  unknown: false,
  foam: 'black',
  options: [],
  qty: 1,
})

try {
  const saved = JSON.parse(localStorage.getItem(STORE))
  if (saved && Array.isArray(saved.dims)) Object.assign(state, saved)
} catch {}

const toggle = (list, id) => {
  const i = list.indexOf(id)
  if (i >= 0) list.splice(i, 1)
  else list.push(id)
}

function pickSize(s) {
  state.size = s.id
  state.dims = [...s.dims]
  state.unknown = false
}

function setDim(i, e) {
  const v = Number(e.target.value)
  if (!Number.isFinite(v)) return
  state.dims[i] = v
  state.size = caseSizes.find((s) => s.dims.every((d, k) => d === state.dims[k]))?.id || 'custom'
}

function fixDim(i) {
  state.dims[i] = Math.min(DIM[1], Math.max(DIM[0], Math.round(state.dims[i] || DIM[0])))
}

/* preview */

const VW = 600
const VH = 400

const view = computed(() => {
  const [L, W] = state.dims.map((d) => Math.min(DIM[1], Math.max(DIM[0], d || DIM[0])))
  const s = Math.min(440 / L, 270 / W)
  const w = L * s
  const h = W * s
  const x = (VW - w) / 2 - 10
  const y = (VH - h) / 2 - 6
  const wall = state.type === 'insert' ? 7 : 16
  return { x, y, w, h, fx: x + wall, fy: y + wall, fw: w - wall * 2, fh: h - wall * 2 }
})

const foam = computed(() => foams.find((f) => f.id === state.foam))

const slots = computed(() => {
  const list = state.contents
  const n = list.length
  if (!n) return []
  const { fx, fy, fw, fh } = view.value
  const wide = fw > fh * 1.5
  const cols = n === 1 ? 1 : n === 2 ? (wide ? 2 : 2) : n === 3 ? (wide ? 3 : 2) : wide ? 3 : 2
  const rows = Math.ceil(n / cols)
  const pad = 12
  const sw = (fw - pad) / cols
  const sh = (fh - pad) / rows
  return list.map((id, i) => ({
    id,
    x: fx + pad / 2 + (i % cols) * sw + 6,
    y: fy + pad / 2 + Math.floor(i / cols) * sh + 6,
    w: sw - 12,
    h: sh - 12,
  }))
})

const shell = computed(() => {
  if (state.type === 'alu') return { fill: '#dfe3ec', stroke: '#4157a3' }
  if (state.type === 'plastic') return { fill: '#66708a', stroke: '#2c3145' }
  return { fill: 'none', stroke: '#4157a3' }
})

const cutFill = computed(() => foam.value.cut)
const cutLine = computed(() => foam.value.edge)

/* summary */

const sizeText = computed(() =>
  state.unknown ? 'Not sure — help me choose' : `${state.dims.map(fmt).join(' × ')} mm (L × W × H inside)`,
)

watch(
  state,
  () => {
    const t = caseTypes.find((c) => c.id === state.type)
    const inside = state.contents.map((id) => caseContents.find((c) => c.id === id).title)
    const opts = state.options.map((id) => caseOptions.find((o) => o.id === id).title)
    const rows = [
      ['Product', t.title],
      ['Contents', inside.join(', ') || '—'],
      ...(state.note.trim() ? [['Details', state.note.trim()]] : []),
      ['Size', sizeText.value],
      ['Foam insert', foam.value.title.toLowerCase()],
      ...(state.type !== 'insert' ? [['Options', opts.join(', ') || 'no options']] : []),
      ['Quantity', `${state.qty} pcs`],
    ]
    emit('change', {
      title: t.title,
      rows,
      list: [],
      ready: inside.length > 0 || state.note.trim().length > 2,
      missing: 'Select what will go inside',
      text: ['Configurator: custom case', ...rows.map(([k, v]) => `${k}: ${v}`)].join('\n'),
    })
    try {
      localStorage.setItem(STORE, JSON.stringify(state))
    } catch {}
  },
  { deep: true, immediate: true },
)
</script>

<template>
  <div class="bld-body">
    <div class="bld-field">
      <p class="bld-q">What do you need?</p>
      <div class="bld-cards">
        <button
          v-for="t in caseTypes"
          :key="t.id"
          type="button"
          class="bld-card"
          :class="{ 'is-on': state.type === t.id }"
          :aria-pressed="state.type === t.id"
          @click="state.type = t.id"
        >
          <strong>{{ t.title }}</strong>
          <span>{{ t.text }}</span>
          <i class="bld-card-check"><PhCheck :size="12" weight="bold" /></i>
        </button>
      </div>
    </div>

    <div class="bld-split">
      <div class="bld-field">
        <p class="bld-q">What will go inside?</p>
        <div class="chip-row">
          <button
            v-for="c in caseContents"
            :key="c.id"
            type="button"
            class="chip chip-btn bld-toggle"
            :class="{ 'is-on': state.contents.includes(c.id) }"
            :aria-pressed="state.contents.includes(c.id)"
            @click="toggle(state.contents, c.id)"
          >
            <PhCheck v-if="state.contents.includes(c.id)" :size="13" weight="bold" />
            {{ c.title }}
          </button>
        </div>
        <label class="field bld-input">
          <span>Models or a list of items <small>— optional</small></span>
          <input v-model="state.note" type="text" placeholder="For example: Sony FX6, 3 lenses, 4 batteries" />
        </label>

        <p class="bld-q bld-q-gap">Size</p>
        <div class="chip-row">
          <button
            v-for="s in caseSizes"
            :key="s.id"
            type="button"
            class="chip chip-btn"
            :class="{ 'chip-solid': !state.unknown && state.size === s.id }"
            @click="pickSize(s)"
          >
            {{ s.title }}
          </button>
          <button
            type="button"
            class="chip chip-btn"
            :class="{ 'chip-solid': state.unknown }"
            @click="state.unknown = !state.unknown"
          >
            I am not sure of the size
          </button>
        </div>
        <div v-if="!state.unknown" class="bld-dims">
          <label v-for="(name, i) in ['Length', 'Width', 'Height']" :key="name" class="field">
            <span>{{ name }}, mm</span>
            <input
              type="number"
              inputmode="numeric"
              :min="DIM[0]"
              :max="DIM[1]"
              step="10"
              :value="state.dims[i]"
              @input="setDim(i, $event)"
              @blur="fixDim(i)"
            />
          </label>
        </div>
        <p v-else class="bld-tip">No problem: we will work out the size from your equipment list or from photos.</p>
      </div>

      <figure class="bld-preview-card">
        <svg :viewBox="`0 0 ${VW} ${VH}`" role="img" aria-label="Case sketch, top view">
          <defs>
            <pattern id="case-dots" width="10" height="10" patternUnits="userSpaceOnUse">
              <circle cx="2" cy="2" r="1" fill="rgba(255,255,255,0.12)" />
            </pattern>
          </defs>

          <g v-if="state.type !== 'insert' && state.options.includes('wheels')">
            <rect :x="view.x + view.w - 10" :y="view.y - 12" width="40" height="18" rx="9" fill="#121626" />
            <rect :x="view.x + view.w - 10" :y="view.y + view.h - 6" width="40" height="18" rx="9" fill="#121626" />
          </g>

          <rect
            v-if="state.type !== 'insert'"
            :x="view.x + view.w / 2 - 50"
            :y="view.y - 20"
            width="100"
            height="30"
            rx="12"
            fill="none"
            :stroke="shell.stroke"
            stroke-width="6"
          />

          <rect
            :x="view.x"
            :y="view.y"
            :width="view.w"
            :height="view.h"
            :rx="state.type === 'alu' ? 10 : 24"
            :fill="shell.fill"
            :stroke="shell.stroke"
            :stroke-width="state.type === 'insert' ? 2 : 2.5"
            :stroke-dasharray="state.type === 'insert' ? '8 7' : null"
          />
          <g v-if="state.type === 'alu'" fill="#b8c0d6" stroke="#4157a3" stroke-width="1.5">
            <rect :x="view.x - 4" :y="view.y - 4" width="28" height="28" rx="5" />
            <rect :x="view.x + view.w - 24" :y="view.y - 4" width="28" height="28" rx="5" />
            <rect :x="view.x - 4" :y="view.y + view.h - 24" width="28" height="28" rx="5" />
            <rect :x="view.x + view.w - 24" :y="view.y + view.h - 24" width="28" height="28" rx="5" />
          </g>

          <rect :x="view.fx" :y="view.fy" :width="view.fw" :height="view.fh" :rx="state.type === 'alu' ? 6 : 14" :fill="foam.color" />
          <rect :x="view.fx" :y="view.fy" :width="view.fw" :height="view.fh" :rx="state.type === 'alu' ? 6 : 14" fill="url(#case-dots)" />

          <svg
            v-for="s in slots"
            :key="s.id"
            :x="s.x"
            :y="s.y"
            :width="Math.max(10, s.w)"
            :height="Math.max(10, s.h)"
            viewBox="0 0 100 100"
            preserveAspectRatio="xMidYMid meet"
            class="case-cut"
            :style="{ '--cut': cutFill, '--cut-line': cutLine }"
          >
            <template v-if="s.id === 'camera'">
              <rect x="6" y="30" width="54" height="44" rx="7" />
              <rect x="14" y="20" width="20" height="12" rx="3" />
              <circle cx="78" cy="52" r="17" />
            </template>
            <template v-else-if="s.id === 'drone'">
              <path d="M 22 22 L 78 78 M 78 22 L 22 78" class="case-cut-arm" />
              <circle cx="20" cy="20" r="14" />
              <circle cx="80" cy="20" r="14" />
              <circle cx="20" cy="80" r="14" />
              <circle cx="80" cy="80" r="14" />
              <rect x="38" y="38" width="24" height="24" rx="5" />
            </template>
            <template v-else-if="s.id === 'tools'">
              <rect x="6" y="14" width="66" height="13" rx="6.5" />
              <circle cx="82" cy="20" r="11" />
              <rect x="6" y="44" width="88" height="12" rx="6" />
              <rect x="6" y="72" width="54" height="14" rx="7" />
              <rect x="66" y="70" width="28" height="18" rx="5" />
            </template>
            <template v-else-if="s.id === 'devices'">
              <rect x="10" y="12" width="46" height="76" rx="9" />
              <rect x="66" y="16" width="22" height="50" rx="7" />
              <circle cx="77" cy="80" r="8" />
            </template>
            <template v-else-if="s.id === 'laptop'">
              <rect x="6" y="18" width="88" height="64" rx="6" />
            </template>
            <template v-else>
              <ellipse cx="42" cy="50" rx="34" ry="26" />
              <circle cx="84" cy="34" r="10" />
              <circle cx="84" cy="68" r="10" />
            </template>
          </svg>

          <text
            v-if="!slots.length"
            :x="view.fx + view.fw / 2"
            :y="view.fy + view.fh / 2"
            text-anchor="middle"
            dominant-baseline="middle"
            class="case-empty"
            :fill="state.foam === 'grey' ? '#121626' : '#ffffff'"
          >
            Select what to put inside
          </text>

          <g class="case-dim">
            <line :x1="view.x" :y1="view.y + view.h + 30" :x2="view.x + view.w" :y2="view.y + view.h + 30" />
            <line :x1="view.x" :y1="view.y + view.h + 24" :x2="view.x" :y2="view.y + view.h + 36" />
            <line :x1="view.x + view.w" :y1="view.y + view.h + 24" :x2="view.x + view.w" :y2="view.y + view.h + 36" />
            <text :x="view.x + view.w / 2" :y="view.y + view.h + 34" text-anchor="middle">
              {{ state.unknown ? 'length ?' : `${fmt(state.dims[0])} mm` }}
            </text>
            <line :x1="view.x + view.w + 46" :y1="view.y" :x2="view.x + view.w + 46" :y2="view.y + view.h" />
            <line :x1="view.x + view.w + 40" :y1="view.y" :x2="view.x + view.w + 52" :y2="view.y" />
            <line :x1="view.x + view.w + 40" :y1="view.y + view.h" :x2="view.x + view.w + 52" :y2="view.y + view.h" />
            <text
              :x="view.x + view.w + 50"
              :y="view.y + view.h / 2"
              text-anchor="middle"
              :transform="`rotate(-90 ${view.x + view.w + 50} ${view.y + view.h / 2})`"
            >
              {{ state.unknown ? 'width ?' : `${fmt(state.dims[1])} mm` }}
            </text>
          </g>
        </svg>
        <figcaption>
          Top view, case open.
          {{ state.unknown ? 'We will choose the size to suit your equipment.' : `Depth ${fmt(state.dims[2])} mm.` }}
          We will cut the pockets exactly to the shape of your items.
        </figcaption>
      </figure>
    </div>

    <div class="bld-fields">
      <div class="bld-field">
        <p class="bld-q">Insert colour</p>
        <div class="bld-swatches">
          <button
            v-for="f in foams"
            :key="f.id"
            type="button"
            class="bld-swatch-btn"
            :class="{ 'is-on': state.foam === f.id }"
            :aria-pressed="state.foam === f.id"
            @click="state.foam = f.id"
          >
            <i
              class="bld-swatch"
              :style="{ '--swatch': f.accent ? `linear-gradient(135deg, ${f.color} 50%, ${f.accent} 50%)` : f.color }"
            />
            {{ f.title }}
          </button>
        </div>
        <p v-if="foam.hint" class="bld-tip">{{ foam.hint }}: the top layer is dark, and the bottom of the pocket is bright.</p>
      </div>

      <div class="bld-field">
        <template v-if="state.type !== 'insert'">
          <p class="bld-q">Extras</p>
          <div class="chip-row">
            <button
              v-for="o in caseOptions"
              :key="o.id"
              type="button"
              class="chip chip-btn bld-toggle"
              :class="{ 'is-on': state.options.includes(o.id) }"
              :aria-pressed="state.options.includes(o.id)"
              @click="toggle(state.options, o.id)"
            >
              <PhCheck v-if="state.options.includes(o.id)" :size="13" weight="bold" />
              {{ o.title }}
            </button>
          </div>
        </template>
        <p class="bld-q" :class="{ 'bld-q-gap': state.type !== 'insert' }">How many</p>
        <Stepper v-model="state.qty" :min="1" :max="500" label="Quantity">{{ state.qty }} pcs</Stepper>
      </div>
    </div>
  </div>
</template>
