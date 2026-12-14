<script setup>
import { onBeforeUnmount, onMounted, ref } from 'vue'
import gsap from 'gsap'

import CompanyMark from './CompanyMark.vue'
import { jump, reduced, startScroll } from '../lib/scroll.js'
import { ui } from '../lib/ui.js'

const root = ref(null)
const mark = ref(null)
let tl = null

const LIFT = 0.92
const ROUND_OUT = '0% 0% 50% 50% / 0vh 0vh 16vh 16vh'

function clearBootPlate() {
  document.getElementById('boot')?.remove()
}

function unlock() {
  document.documentElement.classList.remove('booting', 'is-locked')
}

function finish() {
  unlock()
  gsap.set(root.value, { visibility: 'hidden', pointerEvents: 'none' })
  if (!location.hash) jump(0)
  if (!ui.product && !ui.legal) startScroll()
}

onMounted(() => {
  if (reduced || !root.value) {
    ui.boot = false
    clearBootPlate()
    unlock()
    return
  }

  const el = root.value
  const panels = [...el.querySelectorAll('.start-panel')].reverse()
  const words = el.querySelectorAll('.start-title span')
  const rule = el.querySelector('.start-rule')
  const tag = el.querySelector('.start-tag')

  gsap.set(el, { visibility: 'visible' })
  clearBootPlate()

  tl = gsap.timeline({ onComplete: finish })
  tl.add(() => mark.value?.play(), 0.15)
    .from(words, { yPercent: 120, duration: 0.85, ease: 'expo.out', stagger: 0.08, immediateRender: true }, 0.42)
    .from(rule, { scaleX: 0, duration: 0.7, ease: 'expo.out' }, 0.72)
    .from(tag, { opacity: 0, y: 12, duration: 0.55, ease: 'power2.out' }, 0.9)
    .add(() => {
      ui.playAt = performance.now() + LIFT * 1000
      ui.revealAt = ui.playAt
      ui.boot = false
    }, 1.85)
    .to(el.querySelector('.start-content'), { yPercent: -28, opacity: 0, duration: 0.42, ease: 'power2.in' }, 1.85)
    .to(panels, { yPercent: -100, borderRadius: ROUND_OUT, duration: LIFT, ease: 'power4.inOut', stagger: 0.08 }, 1.85)
})

onBeforeUnmount(() => tl?.kill())
</script>

<template>
  <div v-if="!reduced" ref="root" class="start" role="presentation">
    <div class="start-panel start-panel-soft" />
    <div class="start-panel start-panel-main">
      <div class="start-content">
        <CompanyMark ref="mark" class="start-logo" ink />
        <p class="start-title"><span>HEX</span><span>SPACE</span></p>
        <i class="start-rule" />
        <p class="start-tag">Modular storage systems</p>
      </div>
    </div>
  </div>
</template>
