<script setup>
import { ref } from 'vue'
import gsap from 'gsap'

import CompanyMark from './CompanyMark.vue'
import { reduced } from '../lib/scroll.js'
import { ui } from '../lib/ui.js'

const root = ref(null)
const label = ref('')
const mark = ref(null)
let tl = null

const ROUND_IN = '50% 50% 0% 0% / 16vh 16vh 0vh 0vh'
const FLAT = '0% 0% 0% 0% / 0vh 0vh 0vh 0vh'
const ROUND_OUT = '0% 0% 50% 50% / 0vh 0vh 16vh 16vh'

function cover(text) {
  label.value = text || ''
  if (reduced || !root.value) return Promise.resolve()
  ui.curtain = true
  ui.revealAt = 0
  const el = root.value
  const panels = el.querySelectorAll('.curtain-panel')
  tl?.kill()
  return new Promise((resolve) => {
    tl = gsap.timeline()
    tl.set(el, { visibility: 'visible', pointerEvents: 'auto' })
      .set(el.querySelector('.curtain-content'), { opacity: 1, yPercent: 0 })
      .fromTo(panels, { y: 0, yPercent: 100, borderRadius: ROUND_IN }, { yPercent: 0, borderRadius: FLAT, duration: 0.75, ease: 'power4.inOut', stagger: 0.09 })
    tl.add(() => mark.value?.play(), 0.3)
      .fromTo(el.querySelector('.curtain-label span'), { yPercent: 115 }, { yPercent: 0, duration: 0.7, ease: 'expo.out' }, 0.5)
      .call(resolve, null, 0.82)
  })
}

function reveal() {
  if (reduced || !root.value) {
    ui.curtain = false
    return
  }
  const el = root.value
  const panels = [...el.querySelectorAll('.curtain-panel')].reverse()
  const run = () => {
    tl = gsap.timeline({
      onStart: () => {
        ui.curtain = false
        ui.revealAt = performance.now()
      },
      onComplete: () => gsap.set(el, { visibility: 'hidden', pointerEvents: 'none' }),
    })
    tl.to(el.querySelector('.curtain-content'), { yPercent: -40, opacity: 0, duration: 0.45, ease: 'power2.in' })
      .to(panels, { yPercent: -100, borderRadius: ROUND_OUT, duration: 0.8, ease: 'power4.inOut', stagger: 0.09 }, 0.12)
  }
  if (tl && tl.isActive()) tl.eventCallback('onComplete', run)
  else run()
}

defineExpose({ cover, reveal })
</script>

<template>
  <div ref="root" class="curtain" aria-hidden="true">
    <div class="curtain-panel curtain-panel-soft" />
    <div class="curtain-panel curtain-panel-main">
      <div class="curtain-content">
        <CompanyMark ref="mark" class="curtain-logo" ink />
        <p class="curtain-label"><span>{{ label }}</span></p>
      </div>
    </div>
  </div>
</template>
