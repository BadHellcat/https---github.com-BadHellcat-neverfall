<script setup>
import { computed } from 'vue'

const props = defineProps({
  type: { type: String, required: true },
  w: { type: Number, default: 1 },
  h: { type: Number, default: 1 },
})

const W = computed(() => props.w * 100)
const H = computed(() => props.h * 100)
const cx = computed(() => W.value / 2)

const hex = (x, y, r) =>
  Array.from({ length: 6 }, (_, i) => {
    const a = (Math.PI / 3) * i + Math.PI / 6
    return `${(x + r * Math.cos(a)).toFixed(1)},${(y + r * Math.sin(a)).toFixed(1)}`
  }).join(' ')

const molleSlots = computed(() => {
  const out = []
  const cols = props.w * 3
  const rows = props.h * 4
  const gx = (W.value - 24) / cols
  const gy = (H.value - 24) / rows
  for (let r = 0; r < rows; r++)
    for (let c = 0; c < cols; c++) out.push({ x: 12 + c * gx + gx * 0.18, y: 12 + r * gy + gy * 0.34, w: gx * 0.64, h: gy * 0.32 })
  return out
})

const tableDots = computed(() => {
  const out = []
  for (let x = 30; x < W.value - 20; x += 14) for (let y = 34; y < H.value - 18; y += 14) out.push({ x, y })
  return out
})
</script>

<template>
  <svg class="module-art" :viewBox="`0 0 ${W} ${H}`" preserveAspectRatio="none" aria-hidden="true">
    <template v-if="type === 'drawer'">
      <rect class="ma-face" x="5" y="5" :width="W - 10" :height="H - 10" rx="7" />
      <rect class="ma-fine" x="13" y="13" :width="W - 26" :height="H - 26" rx="4" />
      <rect class="ma-accent" :x="cx - 18" y="38" width="36" height="8" rx="4" />
      <line class="ma-fine" :x1="cx - 10" y1="66" :x2="cx + 10" y2="66" />
    </template>

    <template v-else-if="type === 'deep'">
      <rect class="ma-face" x="5" y="5" :width="W - 10" :height="H - 10" rx="7" />
      <rect class="ma-fine" x="13" y="13" :width="W - 26" :height="H - 26" rx="4" />
      <rect class="ma-accent" :x="cx - 20" y="40" width="40" height="9" rx="4.5" />
      <line class="ma-fine" x1="22" :y1="H - 34" :x2="W - 22" :y2="H - 34" />
    </template>

    <template v-else-if="type === 'shelf'">
      <rect class="ma-inner" x="5" y="5" :width="W - 10" :height="H - 10" rx="5" />
      <rect class="ma-line" x="5" y="5" :width="W - 10" :height="H - 10" rx="5" fill="none" />
      <rect class="ma-face" x="5" y="50" :width="W - 10" height="6" />
      <rect class="ma-face" x="18" y="22" width="9" height="28" rx="1.5" />
      <rect class="ma-face" x="29" y="27" width="8" height="23" rx="1.5" />
      <rect class="ma-face" x="39" y="19" width="10" height="31" rx="1.5" transform="rotate(8 44 50)" />
      <rect class="ma-face" :x="W - 42" y="72" width="26" height="16" rx="3" />
      <rect class="ma-face" x="18" y="76" width="16" height="12" rx="3" />
    </template>

    <template v-else-if="type === 'molle'">
      <rect class="ma-face" x="5" y="5" :width="W - 10" :height="H - 10" rx="6" />
      <rect v-for="(s, i) in molleSlots" :key="i" class="ma-slot" :x="s.x" :y="s.y" :width="s.w" :height="s.h" rx="2.5" />
    </template>

    <template v-else-if="type === 'hooks'">
      <rect class="ma-inner" x="5" y="5" :width="W - 10" :height="H - 10" rx="5" />
      <rect class="ma-line" x="5" y="5" :width="W - 10" :height="H - 10" rx="5" fill="none" />
      <rect class="ma-face" x="12" y="18" :width="W - 24" height="9" rx="3" />
      <path
        v-for="x in [24, 42, 60, 78]"
        :key="x"
        class="ma-hook"
        :d="`M ${x} 27 v 30 q 0 10 9 10 q 7 0 7 -9`"
      />
      <path class="ma-fine" d="M 33 67 l -4 18 h 12 z" />
      <circle class="ma-face" cx="69" cy="80" r="7" />
    </template>

    <template v-else-if="type === 'case'">
      <rect class="ma-face" x="7" y="16" :width="W - 14" :height="H - 24" rx="8" />
      <line class="ma-line" x1="7" y1="40" :x2="W - 7" y2="40" />
      <rect class="ma-accent" x="22" y="35" width="10" height="10" rx="2" />
      <rect class="ma-accent" :x="W - 32" y="35" width="10" height="10" rx="2" />
      <path class="ma-line" :d="`M ${cx - 14} 16 v -6 h 28 v 6`" fill="none" />
      <polygon class="ma-fine" :points="hex(cx, 64, 13)" />
    </template>

    <template v-else-if="type === 'bin'">
      <rect class="ma-inner" x="5" y="5" :width="W - 10" :height="H - 10" rx="5" />
      <rect class="ma-line" x="5" y="5" :width="W - 10" :height="H - 10" rx="5" fill="none" />
      <path class="ma-face" d="M 14 30 H 86 L 81 92 H 19 Z" />
      <rect class="ma-slot" x="40" y="40" width="20" height="7" rx="3.5" />
      <line class="ma-fine" x1="22" y1="62" x2="78" y2="62" />
    </template>

    <template v-else-if="type === 'cabinet'">
      <rect class="ma-face" x="5" y="5" :width="W - 10" :height="H - 10" rx="7" />
      <rect class="ma-fine" x="14" y="14" :width="W - 28" :height="H - 28" rx="4" />
      <rect class="ma-accent" :x="W - 28" :y="H / 2 - 20" width="7" height="40" rx="3.5" />
      <circle class="ma-fine" cx="18" cy="34" r="2.5" />
      <circle class="ma-fine" cx="18" :cy="H - 34" r="2.5" />
    </template>

    <template v-else-if="type === 'table'">
      <rect class="ma-inner" x="5" y="5" :width="W - 10" :height="H - 10" rx="5" />
      <rect class="ma-line" x="5" y="5" :width="W - 10" :height="H - 10" rx="5" fill="none" />
      <path class="ma-face" :d="`M 14 26 H ${W - 14} L ${W - 24} 58 H 24 Z`" />
      <circle v-for="(d, i) in tableDots.filter((p) => p.y < 50 && p.x > 34 && p.x < W - 34)" :key="i" class="ma-dot" :cx="d.x" :cy="d.y" r="1.6" />
      <line class="ma-line" x1="30" y1="58" x2="44" y2="88" />
      <line class="ma-line" :x1="W - 30" y1="58" :x2="W - 44" y2="88" />
      <circle class="ma-accent" cx="20" cy="18" r="4" />
      <circle class="ma-accent" :cx="W - 20" cy="18" r="4" />
    </template>
  </svg>
</template>
