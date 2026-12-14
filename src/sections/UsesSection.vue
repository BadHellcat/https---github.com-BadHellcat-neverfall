<script setup>
import { onBeforeUnmount, onMounted, ref } from 'vue'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { uses } from '../data/content.js'

const section = ref(null)
const track = ref(null)
let ctx

onMounted(() => {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
  ctx = gsap.matchMedia()
  ctx.add('(min-width: 900px)', () => {
    const distance = () => track.value.scrollWidth - window.innerWidth + 64
    gsap.to(track.value, {
      x: () => -distance(),
      ease: 'none',
      scrollTrigger: {
        trigger: section.value,
        start: 'top top',
        end: () => `+=${distance()}`,
        pin: true,
        scrub: 0.6,
        invalidateOnRefresh: true,
      },
    })
    gsap.utils.toArray('.use-card img', track.value).forEach((img) => {
      gsap.fromTo(img, { scale: 1.06 }, { scale: 1, ease: 'none', scrollTrigger: { trigger: section.value, start: 'top top', end: () => `+=${distance()}`, scrub: true } })
    })
  })
})

onBeforeUnmount(() => ctx?.revert())
</script>

<template>
  <section ref="section" class="section uses">
    <div class="wrap uses-head">
      <!-- <p class="eyebrow" data-reveal>Applications</p> -->
      <h2 class="section-title" data-split>Where HEX systems work</h2>
    </div>
    <div ref="track" class="uses-track">
      <figure v-for="(use, i) in uses" :key="use.title" class="use-card">
        <img :src="use.image" :alt="use.title" loading="lazy" />
        <figcaption>
          <span class="use-index">{{ String(i + 1).padStart(2, '0') }}</span>
          {{ use.title }}
        </figcaption>
      </figure>
    </div>
  </section>
</template>
