<script setup>
import { onBeforeUnmount, onMounted, ref } from 'vue'
import gsap from 'gsap'
import { production, steps } from '../data/content.js'

const line = ref(null)
const list = ref(null)
let tween

onMounted(() => {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
  tween = gsap.fromTo(line.value, { scaleY: 0 }, { scaleY: 1, ease: 'none', scrollTrigger: { trigger: list.value, start: 'top 70%', end: 'bottom 60%', scrub: true } })
})

onBeforeUnmount(() => {
  tween?.scrollTrigger?.kill()
  tween?.kill()
})
</script>

<template>
  <section id="process" class="section">
    <div class="wrap process">
      <header class="section-head process-head">
        <!-- <p class="eyebrow" data-reveal>How we work</p> -->
        <h2 class="section-title" data-split>From measuring to installation — one team</h2>
        <p class="section-lede" data-reveal>{{ production.caption }}</p>
        <div class="chip-row" data-reveal>
          <span v-for="tool in production.tools" :key="tool" class="chip">{{ tool }}</span>
        </div>
      </header>
      <div ref="list" class="steps-wrap">
        <span class="steps-rail" aria-hidden="true"><span ref="line" class="steps-line" /></span>
        <ol class="steps">
        <li v-for="(step, i) in steps" :key="step.title" class="step" data-reveal>
          <span class="step-num">{{ String(i + 1).padStart(2, '0') }}</span>
          <div class="step-body">
            <span class="step-tag">{{ step.tag }}</span>
            <h3>{{ step.title }}</h3>
            <p>{{ step.text }}</p>
          </div>
          <img class="step-img" :src="step.image" :alt="step.title" loading="lazy" />
        </li>
        </ol>
      </div>
    </div>
  </section>
</template>
