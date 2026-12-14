<script setup>
import { onBeforeUnmount, onMounted, ref } from 'vue'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { PhArrowUpRight } from '@phosphor-icons/vue'
import { about } from '../data/content.js'

const count = ref(window.matchMedia('(prefers-reduced-motion: reduce)').matches ? about.stat.value : 0)
const statEl = ref(null)
let trigger

onMounted(() => {
  if (count.value) return
  const state = { v: 0 }
  trigger = ScrollTrigger.create({
    trigger: statEl.value,
    start: 'top 80%',
    once: true,
    onEnter: () => gsap.to(state, { v: about.stat.value, duration: 1.6, ease: 'power3.out', onUpdate: () => (count.value = Math.round(state.v)) }),
  })
})

onBeforeUnmount(() => trigger?.kill())
</script>

<template>
  <section id="about" class="section">
    <div class="wrap">
      <header class="section-head">
        <!-- <p class="eyebrow" data-reveal>About us</p> -->
        <h2 class="section-title" data-split>HEXSPACE engineering quality</h2>
      </header>

      <div class="about-grid">
        <div class="about-main">
          <p class="about-lede" data-reveal>{{ about.lede }}</p>
          <p v-for="p in about.story" :key="p" class="about-text" data-reveal>{{ p }}</p>
        </div>
        <aside ref="statEl" class="about-stat" data-reveal>
          <span class="stat-value">{{ count }}{{ about.stat.suffix }}</span>
          <span class="stat-label">{{ about.stat.label }}</span>
          <div class="about-origin">
            <strong>{{ about.origin.title }}</strong>
            <p>{{ about.origin.text }}</p>
          </div>
        </aside>
      </div>

      <div class="about-critical" data-reveal>
        <p>{{ about.critical }}</p>
      </div>

      <div class="cycle" data-reveal>
        <div class="cycle-head">
          <strong>{{ about.method.title }}</strong>
          <span>{{ about.method.text }}</span>
        </div>
        <ol class="cycle-list">
          <li v-for="(stage, i) in about.cycle" :key="stage"><span>{{ i + 1 }}</span>{{ stage }}</li>
        </ol>
      </div>

      <div class="dir-grid">
        <article v-for="d in about.directions" :key="d.title" class="dir-card" data-reveal>
          <h3>{{ d.title }}</h3>
          <p>{{ d.text }}</p>
        </article>
      </div>

      <figure class="mission" data-reveal>
        <blockquote>«{{ about.quote }}»</blockquote>
        <figcaption>
          <strong>Mission: {{ about.mission.toLowerCase() }}.</strong>
          <span>{{ about.missionText }}</span>
        </figcaption>
      </figure>

      <RouterLink to="/about" class="more-link" data-reveal>
        More about the company
        <PhArrowUpRight :size="16" weight="bold" />
      </RouterLink>
    </div>
  </section>
</template>
