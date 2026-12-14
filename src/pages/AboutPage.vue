<script setup>
import { ref } from 'vue'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { PhArrowRight } from '@phosphor-icons/vue'

import { about, advantages, production } from '../data/content.js'
import { aboutStats, cycleNotes, directionImages } from '../data/pages.js'
import { splitWords, usePageMotion } from '../lib/motion.js'

const root = ref(null)
const stats = ref(aboutStats.map((s) => s.value))
const stage = ref(-1)

usePageMotion(root, ({ el, delay, reduced: still }) => {
  if (still) {
    stage.value = about.cycle.length - 1
    return
  }
  stats.value = aboutStats.map(() => 0)

  const intro = gsap.timeline({ delay })
  intro
    .from(splitWords(el.querySelector('.page-title')), { yPercent: 118, rotate: 4, duration: 1.15, ease: 'expo.out', stagger: 0.06 })
    .from(el.querySelectorAll('.hero-in'), { opacity: 0, y: 26, duration: 0.9, ease: 'expo.out', stagger: 0.08 }, 0.3)
    .fromTo(el.querySelectorAll('.about-hex-line'), { strokeDashoffset: 1400 }, { strokeDashoffset: 0, duration: 2.2, ease: 'power2.inOut', stagger: 0.12 }, 0)
    .from(el.querySelectorAll('.about-hex-face'), { opacity: 0, scale: 0.5, transformOrigin: '50% 50%', duration: 0.9, ease: 'back.out(1.8)', stagger: 0.1 }, 0.85)
    .from(el.querySelectorAll('.about-stat'), { y: 48, opacity: 0, duration: 1, ease: 'expo.out', stagger: 0.08 }, 0.45)
    .add(() => countStats(), 0.7)

  gsap.to(el.querySelector('.about-hex'), {
    y: 12,
    duration: 3.4,
    yoyo: true,
    repeat: -1,
    ease: 'sine.inOut',
  })
  gsap.to(el.querySelector('.about-hex-wrap'), {
    rotation: 22,
    yPercent: 14,
    ease: 'none',
    scrollTrigger: { trigger: el.querySelector('.about-hero'), start: 'top top', end: 'bottom top', scrub: true },
  })

  function countStats() {
    if (countStats.done) return
    countStats.done = true
    aboutStats.forEach((s, i) => {
      const o = { v: 0 }
      gsap.to(o, { v: s.value, duration: 1.8, ease: 'power3.out', delay: i * 0.1, onUpdate: () => (stats.value[i] = Math.round(o.v)) })
    })
  }

  el.querySelectorAll('[data-scrub-words]').forEach((p) => {
    const words = splitWords(p)
    gsap.fromTo(words, { opacity: 0.14 }, {
      opacity: 1,
      ease: 'none',
      stagger: 0.1,
      scrollTrigger: { trigger: p, start: 'top 80%', end: 'bottom 45%', scrub: true },
    })
  })

  el.querySelectorAll('.about-origin-media img').forEach((img) => {
    gsap.fromTo(img, { yPercent: -8, scale: 1.08 }, {
      yPercent: 8,
      scale: 1.08,
      ease: 'none',
      scrollTrigger: { trigger: img.parentElement, start: 'top bottom', end: 'bottom top', scrub: true },
    })
  })

  const cycle = el.querySelector('.about-cycle')
  const n = about.cycle.length
  gsap.fromTo(cycle.querySelector('.about-cycle-line i'), { scaleX: 0 }, {
    scaleX: 1,
    ease: 'none',
    scrollTrigger: {
      trigger: cycle,
      start: 'top 70%',
      end: 'bottom 55%',
      scrub: 0.4,
      onUpdate: (self) => (stage.value = Math.min(n - 1, Math.floor(self.progress * n - 0.001))),
      onLeaveBack: () => (stage.value = -1),
    },
  })

  gsap.fromTo(el.querySelectorAll('.about-dir'), { y: 72, opacity: 0 }, {
    y: 0,
    opacity: 1,
    duration: 1.1,
    ease: 'expo.out',
    stagger: 0.1,
    overwrite: 'auto',
    scrollTrigger: { trigger: el.querySelector('.about-dirs'), start: 'top 78%', once: true },
  })

  el.querySelectorAll('.about-dir img').forEach((img) => {
    gsap.fromTo(img, { yPercent: -8 }, {
      yPercent: 8,
      ease: 'none',
      scrollTrigger: { trigger: img.closest('.about-dir'), start: 'top bottom', end: 'bottom top', scrub: true },
    })
  })

  gsap.fromTo(el.querySelectorAll('.about-adv'), { x: -40, opacity: 0 }, {
    x: 0,
    opacity: 1,
    duration: 1,
    ease: 'expo.out',
    stagger: 0.08,
    overwrite: 'auto',
    scrollTrigger: { trigger: el.querySelector('.about-advs'), start: 'top 80%', once: true },
  })
})
</script>

<template>
  <div ref="root" class="page page-about">
    <section class="page-hero about-hero">
      <div class="wrap about-hero-inner">
        <div class="about-hero-copy">
          <!-- <p class="eyebrow hero-in">About us</p> -->
          <h1 class="page-title page-title-md">HEXSPACE engineering quality</h1>
          <p class="page-lede hero-in">{{ about.lede }}</p>
          <div class="page-hero-actions hero-in">
            <RouterLink to="/catalog" class="btn btn-primary">
              View catalog
              <PhArrowRight :size="18" weight="bold" />
            </RouterLink>
            <RouterLink to="/contacts" class="btn btn-ghost">Visit the showroom</RouterLink>
          </div>
        </div>
        <div class="about-hex-wrap">
          <svg class="about-hex" viewBox="-130 -130 260 260" aria-hidden="true">
            <polygon class="about-hex-line" points="0,-118 102,-59 102,59 0,118 -102,59 -102,-59" stroke-dasharray="1400" />
            <polygon class="about-hex-line about-hex-inner" points="0,-84 73,-42 73,42 0,84 -73,42 -73,-42" stroke-dasharray="1400" />
            <polygon class="about-hex-face" points="0,-46 40,-23 0,0 -40,-23" fill="#d3dcfa" />
            <polygon class="about-hex-face" points="0,0 40,-23 40,23 0,46" fill="#4157a3" />
            <polygon class="about-hex-face" points="0,0 0,46 -40,23 -40,-23" fill="#9fb0ec" />
          </svg>
        </div>
      </div>
    </section>

    <section class="about-stats wrap" aria-label="Figures">
      <div v-for="(s, i) in aboutStats" :key="s.label" class="about-stat">
        <strong>{{ stats[i] }}{{ s.suffix }}</strong>
        <span>{{ s.label }}</span>
      </div>
    </section>

    <section class="section about-story">
      <div class="wrap about-story-inner">
        <p class="eyebrow about-sticky">Our story</p>
        <div class="about-story-text">
          <p v-for="p in about.story" :key="p" data-scrub-words>{{ p }}</p>
        </div>
      </div>
    </section>

    <section class="section section-soft about-origin">
      <div class="wrap about-origin-inner">
        <div class="about-origin-media" data-clip>
          <img src="/media/use-cinema.webp" alt="Cases for film equipment" loading="lazy" />
        </div>
        <div class="about-origin-copy">
          <!-- <p class="eyebrow" data-reveal>Where we come from</p> -->
          <h2 class="section-title" data-split>{{ about.origin.title }}</h2>
          <p class="section-lede" data-reveal>{{ about.origin.text }}</p>
          <p class="about-critical-text" data-reveal>{{ about.critical }}</p>
          <ul class="about-tools" data-reveal>
            <li v-for="t in production.tools" :key="t">{{ t }}</li>
            <li>Powder coating</li>
          </ul>
        </div>
      </div>
    </section>

    <section class="section about-cycle-section">
      <div class="wrap">
        <header class="section-head">
          <!-- <p class="eyebrow" data-reveal>{{ about.method.title }}</p> -->
          <h2 class="section-title" data-split>From idea to support — one team</h2>
        </header>
        <div class="about-cycle">
          <span class="about-cycle-line" aria-hidden="true"><i /></span>
          <ol>
            <li v-for="(s, i) in about.cycle" :key="s" :class="{ 'is-on': stage >= i }">
              <span class="about-cycle-dot">{{ i + 1 }}</span>
              <strong>{{ s }}</strong>
              <small>{{ cycleNotes[s] }}</small>
            </li>
          </ol>
        </div>
      </div>
    </section>

    <section class="section section-soft about-dirs">
      <div class="wrap">
        <header class="section-head">
          <!-- <p class="eyebrow" data-reveal>Directions</p> -->
          <h2 class="section-title" data-split>Where our systems work</h2>
        </header>
        <div class="about-dir-grid">
          <article v-for="(d, i) in about.directions" :key="d.title" class="about-dir" data-tilt="4">
            <span class="about-dir-media">
              <img :src="directionImages[d.title]" :alt="d.title" loading="lazy" />
            </span>
            <span class="about-dir-body">
              <span class="about-dir-num">{{ String(i + 1).padStart(2, '0') }}</span>
              <h3>{{ d.title }}</h3>
              <p>{{ d.text }}</p>
            </span>
          </article>
        </div>
      </div>
    </section>

    <section class="section about-advs-section">
      <div class="wrap about-advs-inner">
        <header class="section-head">
          <!-- <p class="eyebrow" data-reveal>Why HEX</p> -->
          <h2 class="section-title" data-split>We make it ourselves — we stand behind it</h2>
        </header>
        <ol class="about-advs">
          <li v-for="(a, i) in advantages" :key="a.title" class="about-adv">
            <span>{{ String(i + 1).padStart(2, '0') }}</span>
            <strong>{{ a.title }}</strong>
            <p>{{ a.text }}</p>
          </li>
        </ol>
      </div>
    </section>

    <section class="section section-dark about-mission">
      <div class="wrap">
        <p class="eyebrow eyebrow-light" data-reveal>Mission</p>
        <blockquote class="about-quote" data-scrub-words>«{{ about.quote }}»</blockquote>
        <p class="about-mission-text" data-reveal>
          <strong>{{ about.mission }}.</strong>
          {{ about.missionText }}
        </p>
        <div class="page-hero-actions" data-reveal>
          <RouterLink to="/contacts" class="btn btn-primary">
            Discuss a project
            <PhArrowRight :size="18" weight="bold" />
          </RouterLink>
          <RouterLink to="/catalog" class="btn btn-outline-light">Catalog</RouterLink>
        </div>
      </div>
    </section>
  </div>
</template>
