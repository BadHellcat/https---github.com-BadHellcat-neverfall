<script setup>
import { computed, reactive, watch } from 'vue'
import { PhCheck, PhTelegramLogo } from '@phosphor-icons/vue'

import Stepper from './Stepper.vue'
import { customPlaces, deadlines, fmt, ideas, materials } from '../../data/builder.js'
import { contacts } from '../../data/content.js'

const emit = defineEmits(['change'])

const STORE = 'hex-builder-custom'

const state = reactive({
  what: '',
  place: '',
  dims: ['', '', ''],
  material: '',
  qty: 1,
  deadline: 'Not urgent',
  comment: '',
})

try {
  const saved = JSON.parse(localStorage.getItem(STORE))
  if (saved && Array.isArray(saved.dims)) Object.assign(state, saved)
} catch {}

const telegram = contacts.social.find((s) => s.label === 'Telegram')?.href

/* isometric sketch */

const DEF = [600, 400, 400]
const dimsN = computed(() => state.dims.map((d, i) => Math.min(5000, Math.max(50, Number(d) || DEF[i]))))
const known = computed(() => state.dims.map((d) => Number(d) > 0))

const iso = computed(() => {
  const [L, W, H] = dimsN.value
  const c = Math.cos(Math.PI / 6)
  const p = (x, y, z) => [(x - y) * c, (x + y) * 0.5 - z]
  const raw = {
    a: p(0, 0, H), b: p(L, 0, H), d: p(0, W, H), e: p(L, W, H),
    f: p(L, 0, 0), g: p(L, W, 0), h: p(0, W, 0),
  }
  const xs = Object.values(raw).map((v) => v[0])
  const ys = Object.values(raw).map((v) => v[1])
  const minX = Math.min(...xs)
  const minY = Math.min(...ys)
  const s = Math.min(300 / (Math.max(...xs) - minX), 220 / (Math.max(...ys) - minY))
  const offX = (520 - (Math.max(...xs) - minX) * s) / 2
  const offY = (320 - (Math.max(...ys) - minY) * s) / 2 - 8
  const pt = {}
  for (const [k, [x, y]] of Object.entries(raw)) pt[k] = [offX + (x - minX) * s, offY + (y - minY) * s]
  const poly = (...keys) => keys.map((k) => pt[k].join(',')).join(' ')
  const mid = (k1, k2) => [(pt[k1][0] + pt[k2][0]) / 2, (pt[k1][1] + pt[k2][1]) / 2]
  return {
    top: poly('a', 'b', 'e', 'd'),
    right: poly('b', 'f', 'g', 'e'),
    left: poly('d', 'e', 'g', 'h'),
    lenAt: mid('h', 'g'),
    widAt: mid('g', 'f'),
    hgtAt: mid('d', 'h'),
  }
})

/* summary */

watch(
  state,
  () => {
    const d = state.dims.map((v) => (Number(v) > 0 ? fmt(Number(v)) : '?'))
    const rows = [
      ['What to make', state.what.trim() || '—'],
      ...(state.place ? [['Where', state.place]] : []),
      ['Size', known.value.some(Boolean) ? `${d.join(' × ')} mm (L × W × H)` : 'not known yet'],
      ['Material', state.material || 'please advise'],
      ['Quantity', `${state.qty} pcs`],
      ['Timing', state.deadline],
      ...(state.comment.trim() ? [['Comment', state.comment.trim()]] : []),
    ]
    emit('change', {
      title: 'Custom product',
      rows,
      list: [],
      ready: state.what.trim().length >= 3,
      missing: 'Describe what you need made',
      text: ['Configurator: custom product', ...rows.map(([k, v]) => `${k}: ${v}`)].join('\n'),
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
    <div class="bld-split">
      <div class="bld-field">
        <label class="field bld-input bld-input-lg">
          <span>What do you need made?</span>
          <input v-model="state.what" type="text" maxlength="140" placeholder="For example: a box for a generator in a pickup bed" />
        </label>
        <div class="bld-ideas">
          <span>Ideas:</span>
          <button v-for="idea in ideas" :key="idea" type="button" class="link" @click="state.what = idea">{{ idea }}</button>
        </div>

        <p class="bld-q bld-q-gap">Where will it be used?</p>
        <div class="chip-row">
          <button
            v-for="p in customPlaces"
            :key="p"
            type="button"
            class="chip chip-btn"
            :class="{ 'chip-solid': state.place === p }"
            @click="state.place = state.place === p ? '' : p"
          >
            {{ p }}
          </button>
        </div>

        <p class="bld-q bld-q-gap">Approximate size <small>— if you know it</small></p>
        <div class="bld-dims">
          <label v-for="(name, i) in ['Length', 'Width', 'Height']" :key="name" class="field">
            <span>{{ name }}, mm</span>
            <input v-model="state.dims[i]" type="number" inputmode="numeric" min="0" step="10" placeholder="—" />
          </label>
        </div>
      </div>

      <figure class="bld-preview-card bld-preview-iso">
        <svg viewBox="0 0 520 320" role="img" aria-label="Product sketch">
          <polygon :points="iso.left" class="iso-left" />
          <polygon :points="iso.right" class="iso-right" />
          <polygon :points="iso.top" class="iso-top" />
          <g class="case-dim">
            <text :x="iso.lenAt[0] - 14" :y="iso.lenAt[1] + 26" text-anchor="end">{{ known[0] ? `${fmt(dimsN[0])} mm` : 'length' }}</text>
            <text :x="iso.widAt[0] + 14" :y="iso.widAt[1] + 26" text-anchor="start">{{ known[1] ? `${fmt(dimsN[1])} mm` : 'width' }}</text>
            <text :x="iso.hgtAt[0] - 14" :y="iso.hgtAt[1] + 6" text-anchor="end">{{ known[2] ? `${fmt(dimsN[2])} mm` : 'height' }}</text>
          </g>
        </svg>
        <figcaption>
          <strong>{{ state.what.trim() || 'Your product' }}</strong>
          The sketch changes with the dimensions. An engineer will prepare the exact shape and a 3D model.
        </figcaption>
      </figure>
    </div>

    <div class="bld-fields">
      <div class="bld-field">
        <p class="bld-q">Material</p>
        <div class="chip-row">
          <button
            v-for="m in materials"
            :key="m"
            type="button"
            class="chip chip-btn"
            :class="{ 'chip-solid': state.material === m }"
            @click="state.material = state.material === m ? '' : m"
          >
            <PhCheck v-if="state.material === m" :size="13" weight="bold" />
            {{ m }}
          </button>
        </div>
      </div>

      <div class="bld-field">
        <p class="bld-q">How many</p>
        <Stepper v-model="state.qty" :min="1" :max="500" label="Quantity">{{ state.qty }} pcs</Stepper>
        <p class="bld-q bld-q-gap">When do you need it</p>
        <div class="bld-seg" role="radiogroup" aria-label="Timing">
          <button
            v-for="d in deadlines"
            :key="d"
            type="button"
            role="radio"
            :aria-checked="state.deadline === d"
            :class="{ 'is-on': state.deadline === d }"
            @click="state.deadline = d"
          >
            {{ d }}
          </button>
        </div>
      </div>
    </div>

    <label class="field bld-input">
      <span>Anything else we should know? <small>— optional</small></span>
      <textarea v-model="state.comment" rows="3" placeholder="Load, operating conditions, how to mount it, special requests" />
    </label>

    <a v-if="telegram" class="bld-telegram" :href="telegram" target="_blank" rel="noopener">
      <PhTelegramLogo :size="20" weight="fill" />
      <span>Have a photo, sketch or link to a similar product? Send it to us on Telegram — it helps us understand the task faster.</span>
    </a>
  </div>
</template>
