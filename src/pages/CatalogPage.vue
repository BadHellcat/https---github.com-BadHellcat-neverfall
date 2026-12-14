<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { Flip } from 'gsap/Flip'
import { PhArrowDown, PhArrowRight, PhArrowUpRight, PhSlidersHorizontal } from '@phosphor-icons/vue'

import { productOrder, products } from '../data/content.js'
import { catalogFilters, directions, marquee, productTags } from '../data/pages.js'
import { reduced, scrollTo } from '../lib/scroll.js'
import { splitChars, usePageMotion } from '../lib/motion.js'
import { ui } from '../lib/ui.js'
import { go } from '../lib/nav.js'

gsap.registerPlugin(Flip)

const route = useRoute()

const root = ref(null)
const grid = ref(null)
const filterBar = ref(null)
const pill = ref(null)
const pillLabels = ref(null)
const shown = ref(0)

const initial = catalogFilters.some((f) => f.id === route.query.cat) ? route.query.cat : 'all'
const filter = ref(initial)

const fan = ['molle', 'table', 'lozhement']

const matches = (key, id) => id === 'all' || productTags[key]?.includes(id)
const counts = computed(() => Object.fromEntries(catalogFilters.map((f) => [f.id, productOrder.filter((k) => matches(k, f.id)).length])))
const visibleCount = computed(() => counts.value[filter.value])
const filterTitle = computed(() => catalogFilters.find((f) => f.id === filter.value)?.title)

const tagTitle = (id) => directions.find((d) => d.id === id)?.title || 'Partners'

let countTween
let switchTween
let switchJob = 0

function movePill(instant = false) {
  const bar = filterBar.value
  const btn = bar?.querySelector('.is-active')
  if (!btn || !pill.value || !pillLabels.value) return
  const box = { x: btn.offsetLeft, y: btn.offsetTop, width: btn.offsetWidth, height: btn.offsetHeight }
  const labels = { x: -btn.offsetLeft, y: -btn.offsetTop }
  const pad = 12
  const viewLeft = bar.scrollLeft
  const viewRight = viewLeft + bar.clientWidth
  let left = viewLeft
  if (btn.offsetLeft - pad < viewLeft) left = Math.max(0, btn.offsetLeft - pad)
  else if (btn.offsetLeft + btn.offsetWidth + pad > viewRight) left = btn.offsetLeft + btn.offsetWidth + pad - bar.clientWidth
  const ease = 'power3.out'
  if (instant || reduced) {
    gsap.set(pill.value, box)
    gsap.set(pillLabels.value, labels)
    bar.scrollLeft = left
    return
  }
  gsap.to(pill.value, { ...box, duration: 0.5, ease, overwrite: 'auto' })
  gsap.to(pillLabels.value, { ...labels, duration: 0.5, ease, overwrite: 'auto' })
  if (left !== viewLeft) gsap.to(bar, { scrollLeft: left, duration: 0.5, ease, overwrite: 'auto' })
}

function tweenCount(to) {
  countTween?.kill()
  if (reduced) return (shown.value = to)
  const s = { v: shown.value }
  countTween = gsap.to(s, { v: to, duration: 0.45, ease: 'power2.out', onUpdate: () => (shown.value = Math.round(s.v)) })
}

function setFilter(id) {
  if (id === filter.value) return
  const job = ++switchJob
  switchTween?.kill()
  const rootEl = grid.value
  if (!rootEl || reduced) {
    filter.value = id
    nextTick(() => {
      movePill()
      tweenCount(visibleCount.value)
    })
    return
  }

  const all = [...rootEl.querySelectorAll('.cat-card, .cat-custom')]
  gsap.killTweensOf(all)
  gsap.set(all, { clearProps: 'transform,opacity,top,left,width,height,position' })

  const show = (el) => el.dataset.flipId === 'custom' || matches(el.dataset.flipId, id)
  const hidden = (el) => el.classList.contains('is-hidden')
  const leaving = all.filter((el) => !hidden(el) && !show(el))
  const staying = all.filter((el) => !hidden(el) && show(el))
  rootEl.classList.add('is-sorting')

  const apply = () => {
    if (job !== switchJob) return
    const fromH = rootEl.offsetHeight
    const state = Flip.getState(staying)
    filter.value = id
    nextTick(() => {
      if (job !== switchJob) return
      movePill()
      tweenCount(visibleCount.value)
      const entering = all.filter((el) => show(el) && !staying.includes(el))
      rootEl.classList.add('is-sorting')
      gsap.fromTo(rootEl, { height: fromH }, {
        height: rootEl.offsetHeight,
        duration: 0.55,
        ease: 'power3.inOut',
        overwrite: 'auto',
        onComplete: () => gsap.set(rootEl, { clearProps: 'height' }),
      })
      if (entering.length) {
        gsap.fromTo(entering, { opacity: 0, y: 16 }, {
          opacity: 1,
          y: 0,
          duration: 0.5,
          delay: 0.04,
          stagger: 0.04,
          ease: 'power3.out',
          clearProps: 'opacity,transform',
          overwrite: 'auto',
        })
      }
      Flip.from(state, {
        duration: 0.55,
        ease: 'power3.inOut',
        onComplete: () => {
          if (job !== switchJob) return
          gsap.set(staying, { clearProps: 'transform' })
          rootEl.classList.remove('is-sorting')
          ScrollTrigger.refresh()
        },
      })
    })
  }

  if (!leaving.length) {
    apply()
    return
  }
  switchTween = gsap.timeline({ onComplete: apply })
  switchTween.to(leaving, { opacity: 0, duration: 0.16, ease: 'power1.in', overwrite: 'auto' })
}

watch(() => route.query.cat, (cat) => {
  const id = catalogFilters.some((f) => f.id === cat) ? cat : 'all'
  if (id !== filter.value) setFilter(id)
})

function toGrid() {
  const el = document.getElementById('catalog-grid')
  if (el) scrollTo(el, { offset: -80, duration: 1.4 })
}

function pick(id) {
  setFilter(id)
  toGrid()
}

usePageMotion(root, ({ el, delay, reduced: still, cleanups }) => {
  shown.value = still ? visibleCount.value : 0
  nextTick(() => movePill(true))
  if (still) return

  const title = el.querySelector('.page-title')
  const chars = splitChars(title)
  const intro = gsap.timeline({ delay })
  intro
    .from(chars, { yPercent: 115, rotate: 10, duration: 1.1, ease: 'expo.out', stagger: 0.045 })
    .from(el.querySelectorAll('.hero-in'), { opacity: 0, y: 26, duration: 0.9, ease: 'expo.out', stagger: 0.08 }, 0.25)
    .add(() => tweenCount(visibleCount.value), 0.5)

  const cards = [...el.querySelectorAll('.cat-fan-card')]
  const spots = [
    { x: -170, y: 40, rotation: -12 },
    { x: 20, y: -30, rotation: 3 },
    { x: 190, y: 60, rotation: 14 },
  ]
  intro.fromTo(
    cards,
    { x: 0, y: 260, rotation: 0, opacity: 0, scale: 0.8 },
    {
      x: (i) => spots[i].x,
      y: (i) => spots[i].y,
      rotation: (i) => spots[i].rotation,
      opacity: 1,
      scale: 1,
      duration: 1.4,
      ease: 'expo.out',
      stagger: 0.1,
      onComplete: () => {
        cards.forEach((card, i) => {
          gsap.to(card, { y: `+=${10 + i * 5}`, duration: 2.8 + i * 0.25, yoyo: true, repeat: -1, ease: 'sine.inOut' })
        })
      },
    },
    0.15,
  )

  el.querySelectorAll('.cat-fan-item').forEach((item, i) => {
    gsap.to(item, {
      yPercent: [-18, -40, -26][i],
      ease: 'none',
      scrollTrigger: { trigger: el.querySelector('.cat-hero'), start: 'top top', end: 'bottom top', scrub: true },
    })
  })

  const fanEl = el.querySelector('.cat-fan')
  if (fanEl && window.matchMedia('(pointer: fine)').matches) {
    const items = [...fanEl.querySelectorAll('.cat-fan-item')]
    const movers = items.map((it) => ({ x: gsap.quickTo(it, 'x', { duration: 0.9, ease: 'power3.out' }), r: gsap.quickTo(it, 'rotation', { duration: 0.9, ease: 'power3.out' }) }))
    const move = (e) => {
      const r = fanEl.getBoundingClientRect()
      const k = (e.clientX - r.left) / r.width - 0.5
      movers.forEach((m, i) => {
        m.x(k * (i - 1) * 60 + k * 20)
        m.r(k * (i - 1) * 5)
      })
    }
    const leave = () => movers.forEach((m) => (m.x(0), m.r(0)))
    fanEl.addEventListener('pointermove', move)
    fanEl.addEventListener('pointerleave', leave)
    cleanups.push(() => {
      fanEl.removeEventListener('pointermove', move)
      fanEl.removeEventListener('pointerleave', leave)
    })
  }

  gsap.to(el.querySelectorAll('.page-hex g'), {
    rotation: (i) => (i % 2 ? -40 : 30),
    transformOrigin: '50% 50%',
    ease: 'none',
    scrollTrigger: { trigger: el.querySelector('.cat-hero'), start: 'top top', end: 'bottom top', scrub: true },
  })

  const mm = gsap.matchMedia()
  mm.add('(min-width: 900px)', () => {
    const section = el.querySelector('.cat-dirs')
    const track = el.querySelector('.cat-dirs-track')
    const distance = () => track.scrollWidth - window.innerWidth + 64
    gsap.to(track, {
      x: () => -distance(),
      ease: 'none',
      scrollTrigger: { trigger: section, start: 'top top', end: () => `+=${distance()}`, pin: true, scrub: 0.6, invalidateOnRefresh: true },
    })
    gsap.fromTo(el.querySelector('.cat-dirs-bar i'), { scaleX: 0 }, {
      scaleX: 1,
      ease: 'none',
      scrollTrigger: { trigger: section, start: 'top top', end: () => `+=${distance()}`, scrub: true, invalidateOnRefresh: true },
    })
    track.querySelectorAll('.cat-dir img').forEach((img) => {
      gsap.fromTo(img, { xPercent: -6 }, {
        xPercent: 6,
        ease: 'none',
        scrollTrigger: { trigger: section, start: 'top top', end: () => `+=${distance()}`, scrub: true, invalidateOnRefresh: true },
      })
    })
  })
  cleanups.push(() => mm.revert())

  gsap.from(el.querySelectorAll('.cat-dir'), {
    y: 80,
    opacity: 0,
    duration: 1,
    ease: 'expo.out',
    stagger: 0.07,
    scrollTrigger: { trigger: el.querySelector('.cat-dirs'), start: 'top 75%', once: true },
  })

  gsap.from(grid.value.querySelectorAll('.cat-card:not([style*="display: none"]), .cat-custom'), {
    y: 70,
    opacity: 0,
    duration: 1,
    ease: 'expo.out',
    stagger: 0.07,
    scrollTrigger: { trigger: grid.value, start: 'top 85%', once: true },
  })

  const track = el.querySelector('.marquee-track')
  if (track) {
    const loop = gsap.to(track, { xPercent: -50, ease: 'none', duration: 34, repeat: -1 })
    let calm
    ScrollTrigger.create({
      trigger: el.querySelector('.cat-marquee'),
      start: 'top bottom',
      end: 'bottom top',
      onUpdate: (self) => {
        const v = self.getVelocity()
        loop.timeScale(Math.sign(v || 1) * (1 + Math.min(5, Math.abs(v) / 400)))
        calm?.kill()
        calm = gsap.to(loop, { timeScale: Math.sign(v || 1), duration: 0.8, ease: 'power2.out', delay: 0.1 })
      },
    })
  }
})

function onResize() {
  movePill(true)
}

onMounted(() => {
  window.addEventListener('resize', onResize)
  if (route.query.cat) setTimeout(toGrid, reduced ? 0 : 1100)
})

onBeforeUnmount(() => window.removeEventListener('resize', onResize))
</script>

<template>
  <div ref="root" class="page page-catalog">
    <section class="page-hero cat-hero">
      <svg class="page-hex" viewBox="0 0 1200 700" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <g><polygon points="1010,80 1140,155 1140,305 1010,380 880,305 880,155" /></g>
        <g><polygon points="140,420 230,472 230,576 140,628 50,576 50,472" /></g>
        <g><polygon points="640,520 690,549 690,607 640,636 590,607 590,549" /></g>
      </svg>

      <div class="wrap cat-hero-inner">
        <div class="cat-hero-copy">
          <!-- <p class="eyebrow hero-in">HEX SPACE catalog</p> -->
          <h1 class="page-title">Catalog</h1>
          <p class="page-lede hero-in">
            Modular storage systems, cases and gear on one standard. Ready-made items and made-to-size production.
          </p>
          <div class="page-hero-actions hero-in">
            <button type="button" class="btn btn-primary" @click="toGrid">
              Browse items
              <PhArrowDown :size="18" weight="bold" />
            </button>
            <button type="button" class="btn btn-ghost" @click="go('builder')">Build to order</button>
          </div>
          <dl class="page-facts hero-in">
            <div><dt>{{ directions.length }}</dt><dd>categories</dd></div>
            <div><dt>1</dt><dd>standard for all modules</dd></div>
            <div><dt>∞</dt><dd>custom sizes</dd></div>
          </dl>
        </div>

        <div class="cat-fan" aria-hidden="true">
          <div v-for="key in fan" :key="key" class="cat-fan-item">
            <figure class="cat-fan-card">
              <img :src="products[key].image" :alt="''" />
              <figcaption>{{ products[key].badge }}</figcaption>
            </figure>
          </div>
        </div>
      </div>
    </section>

    <section class="cat-dirs" aria-labelledby="dirs-title">
      <div class="wrap cat-dirs-head">
        <div>
          <!-- <p class="eyebrow">Directions</p> -->
          <h2 id="dirs-title" class="section-title" data-split>Six categories — one standard</h2>
        </div>
        <span class="cat-dirs-bar" aria-hidden="true"><i /></span>
      </div>
      <div class="cat-dirs-track">
        <button v-for="(d, i) in directions" :key="d.id" type="button" class="cat-dir" @click="pick(d.id)">
          <span class="cat-dir-media"><img :src="d.image" :alt="d.title" loading="lazy" /></span>
          <span class="cat-dir-num">{{ String(i + 1).padStart(2, '0') }}</span>
          <span class="cat-dir-body">
            <strong>{{ d.title }}</strong>
            <span>{{ d.text }}</span>
            <em>{{ counts[d.id] ? `${counts[d.id]} in catalog · ` : '' }}made to order <PhArrowUpRight :size="14" weight="bold" /></em>
          </span>
        </button>
      </div>
    </section>

    <section id="catalog-grid" class="section cat-products">
      <div class="wrap">
        <header class="cat-products-head">
          <div>
            <!-- <p class="eyebrow">Items</p> -->
            <h2 class="section-title" data-split>Ready-made products</h2>
          </div>
          <p class="cat-count" aria-live="polite">
            <PhSlidersHorizontal :size="18" weight="bold" />
            <span><b>{{ shown }}</b> · {{ filterTitle }}</span>
          </p>
        </header>

        <div ref="filterBar" class="cat-filter" role="tablist" aria-label="Filter by category">
          <span ref="pill" class="cat-filter-pill" aria-hidden="true">
            <span ref="pillLabels" class="cat-filter-labels">
              <span v-for="f in catalogFilters" :key="f.id" class="cat-filter-label">
                {{ f.title }}
                <sup>{{ counts[f.id] }}</sup>
              </span>
            </span>
          </span>
          <button
            v-for="f in catalogFilters"
            :key="f.id"
            type="button"
            role="tab"
            :aria-selected="filter === f.id"
            :class="{ 'is-active': filter === f.id }"
            @click="setFilter(f.id)"
          >
            {{ f.title }}
            <sup>{{ counts[f.id] }}</sup>
          </button>
        </div>

        <div ref="grid" class="product-grid cat-grid">
          <button
            v-for="key in productOrder"
            :key="key"
            type="button"
            class="product-card cat-card"
            :class="{ 'is-hidden': !matches(key, filter) }"
            :data-flip-id="key"
            data-tilt="4"
            @click="ui.product = products[key]"
          >
            <span class="product-media">
              <img :src="products[key].image" :alt="products[key].title" loading="lazy" />
              <span class="badge">{{ products[key].badge }}</span>
              <span v-if="products[key].sale" class="badge badge-sale">{{ products[key].sale }}</span>
            </span>
            <span class="product-body">
              <span class="cat-tags">
                <i v-for="t in productTags[key]" :key="t">{{ tagTitle(t) }}</i>
              </span>
              <span class="product-title">{{ products[key].title }}</span>
              <span class="product-lede">{{ products[key].lede }}</span>
              <span class="price-row">
                <strong class="price">{{ products[key].price }}</strong>
                <s v-if="products[key].oldPrice" class="price-old">{{ products[key].oldPrice }}</s>
                <span class="cat-more">Details <PhArrowRight :size="14" weight="bold" /></span>
              </span>
            </span>
          </button>

          <article class="cat-custom" data-flip-id="custom">
            <svg viewBox="-60 -60 120 120" width="64" height="64" aria-hidden="true">
              <polygon points="0,-52 45,-26 45,26 0,52 -45,26 -45,-26" fill="none" stroke="currentColor" stroke-width="6" stroke-linejoin="round" />
              <polygon points="0,-22 19,-11 0,0 -19,-11" fill="#ffffff" />
              <polygon points="0,0 19,-11 19,11 0,22" fill="#d3dcfa" />
              <polygon points="0,0 0,22 -19,11 -19,-11" fill="#9fb0ec" />
            </svg>
            <h3>Not finding what you need?</h3>
            <p>We will make it to your size — from a single module to a system for a whole garage or vehicle.</p>
            <div class="cat-custom-actions">
              <button type="button" class="btn btn-light" @click="go('builder')">Build in the configurator</button>
              <RouterLink to="/contacts" class="btn btn-outline-light">Describe your task</RouterLink>
            </div>
          </article>
        </div>
      </div>
    </section>

    <section class="cat-marquee" aria-hidden="true">
      <div class="marquee-track">
        <template v-for="n in 2" :key="n">
          <span v-for="w in marquee" :key="`${n}-${w}`" class="marquee-item">
            {{ w }}
            <svg viewBox="-60 -60 120 120" width="26" height="26"><polygon points="0,-52 45,-26 45,26 0,52 -45,26 -45,-26" /></svg>
          </span>
        </template>
      </div>
    </section>

    <section class="section page-cta">
      <div class="wrap page-cta-inner">
        <h2 class="section-title" data-split>We will find the right system for your task</h2>
        <p class="section-lede" data-reveal>Tell us what you need to store or transport — an engineer will suggest a configuration and calculate the cost.</p>
        <div class="page-hero-actions" data-reveal>
          <RouterLink to="/contacts" class="btn btn-primary">
            Discuss a project
            <PhArrowRight :size="18" weight="bold" />
          </RouterLink>
          <RouterLink to="/about" class="btn btn-ghost">About us</RouterLink>
        </div>
      </div>
    </section>
  </div>
</template>
