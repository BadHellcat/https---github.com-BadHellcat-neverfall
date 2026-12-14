<script setup>
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { PhArrowDown, PhArrowRight, PhArrowUpRight, PhPlus } from '@phosphor-icons/vue'

import CompanyMark from '../components/CompanyMark.vue'
import HeroLogo from '../components/HeroLogo.vue'
import HouseScene from '../components/HouseScene.vue'
import CatalogSection from '../sections/CatalogSection.vue'
import BuilderSection from '../sections/BuilderSection.vue'
import UsesSection from '../sections/UsesSection.vue'
import ProcessSection from '../sections/ProcessSection.vue'
import AdvantagesSection from '../sections/AdvantagesSection.vue'
import AboutSection from '../sections/AboutSection.vue'
import FaqSection from '../sections/FaqSection.vue'
import ServiceSection from '../sections/ServiceSection.vue'
import ContactSection from '../sections/ContactSection.vue'

import { categories, chapters, hero, products } from '../data/content.js'
import { sceneState } from '../scene/store.js'
import { jump, onScroll as subscribe, reduced, scrollTo } from '../lib/scroll.js'
import { usePageMotion } from '../lib/motion.js'
import { home, ui } from '../lib/ui.js'
import { order } from '../lib/nav.js'

const router = useRouter()

sceneState.reduced = reduced

const root = ref(null)
const story = ref(null)
const tvLayer = ref(null)
const fallback = ref(false)
const activeChapter = ref(-1)
const builderRequest = ref(null)

const builderScenes = {
  road: { kind: 'storage', scene: 'car' },
  garage: { kind: 'storage', scene: 'garage' },
  expedition: { kind: 'storage', scene: 'car' },
  cases: { kind: 'case' },
  kitchen: { kind: 'storage', scene: 'kitchen' },
  kids: { kind: 'storage', scene: 'kids' },
}

const outroStats = [
  ['20+', 'years of combined experience of two production teams'],
  ['1 year', 'warranty on all products'],
  ['Custom', 'made to your size'],
  ['6', 'stages of the full cycle'],
]

let centers = []
let storyEnd = 0
let tvPoint = 0
let unsubscribe = null

function measure() {
  if (!story.value) return
  const y = window.scrollY
  centers = [...root.value.querySelectorAll('[data-shot]')].map((el) => {
    const r = el.getBoundingClientRect()
    return r.top + y + r.height / 2
  })
  const voyage = root.value.querySelector('.voyage')
  const vr = voyage.getBoundingClientRect()
  storyEnd = vr.bottom + y
  const marker = story.value.querySelector('.tv-marker')
  const mr = marker.getBoundingClientRect()
  tvPoint = mr.top + y + mr.height / 2 - window.innerHeight / 2
}

function placeTv(y) {
  const el = tvLayer.value
  if (!el || fallback.value) return
  const products = document.getElementById('products')
  const productsTop = products ? products.getBoundingClientRect().top + y : tvPoint + window.innerHeight
  el.style.transform = ''
  el.classList.toggle('is-gone', y > productsTop - window.innerHeight * 0.55)
}

function onScroll(y) {
  const c = y + window.innerHeight / 2
  let t = 0
  if (centers.length) {
    if (c <= centers[0]) t = 0
    else if (c >= centers[centers.length - 1]) t = centers.length - 1
    else {
      for (let i = 0; i < centers.length - 1; i += 1) {
        if (c >= centers[i] && c < centers[i + 1]) {
          t = i + (c - centers[i]) / (centers[i + 1] - centers[i])
          break
        }
      }
    }
  }
  sceneState.t = t
  sceneState.active = y < storyEnd
  placeTv(y)
  const nearest = Math.round(t)
  activeChapter.value = Math.abs(t - nearest) < 0.4 && nearest >= 1 && nearest <= chapters.length ? nearest - 1 : -1
  ui.homeSolid = y > storyEnd - 80 || t > centers.length - 1.5
}

function chapterTop(i) {
  const el = story.value.querySelectorAll('.chapter')[i]
  return el.getBoundingClientRect().top + window.scrollY + el.offsetHeight / 2 - window.innerHeight / 2
}

function targetOf(id) {
  if (id === 'top') return 0
  if (id === 'story') return chapterTop(0)
  if (id === 'catalog' && !fallback.value) return tvPoint
  const el = document.getElementById(id)
  return el ? el.getBoundingClientRect().top + window.scrollY - 72 : null
}

function go(id, { immediate = false } = {}) {
  measure()
  const y = targetOf(id)
  if (y == null) return
  if (immediate) return jump(y)
  scrollTo(y, { duration: id === 'catalog' ? 2.4 : 1.6 })
}

function goChapter(i) {
  scrollTo(chapterTop(i), { duration: 1.8 })
}

function openProduct(key) {
  ui.product = products[key]
}

function build(chapterId) {
  builderRequest.value = { ...(builderScenes[chapterId] || { kind: 'storage' }) }
  go('builder')
}

function buildCaravan() {
  builderRequest.value = { kind: 'caravan', layout: 'expedition', token: Date.now() }
  go('builder')
}

function openCategory(cat) {
  router.push({ path: '/catalog', query: { cat: cat.id } })
}

function words(text) {
  return text.split(' ')
}

home.go = go

usePageMotion(root, ({ el, delay, reduced: still }) => {
  if (still) return
  const q = (s) => [...el.querySelectorAll(s)]

  q('.chapter').forEach((ch) => {
    gsap.fromTo(ch.querySelector('.chapter-progress i'), { scaleX: 0 }, {
      scaleX: 1,
      ease: 'none',
      scrollTrigger: { trigger: ch, start: 'top 40%', end: 'bottom 60%', scrub: true },
    })
  })

  gsap.from(q('.hero-sub > *'), { opacity: 0, y: 26, duration: 1, ease: 'expo.out', stagger: 0.1, delay: 1.4 + delay })
  gsap.from(q('.hero-cue'), { opacity: 0, duration: 1, delay: 2.1 + delay })
  gsap.to(q('.hero-inner'), {
    yPercent: -22,
    opacity: 0,
    scale: 0.94,
    ease: 'none',
    scrollTrigger: { trigger: el.querySelector('.hero'), start: 'top top', end: 'bottom 25%', scrub: true },
  })

  q('.chapter').forEach((ch) => {
    const card = ch.querySelector('.chapter-card')
    const tl = gsap.timeline({ paused: true, defaults: { ease: 'expo.out', duration: 0.9 } })
    tl.from(card, { opacity: 0, y: 40, duration: 0.6, ease: 'power2.out' })
      .from(card.querySelector('.chapter-index'), { yPercent: 110 }, 0)
      .from(card.querySelectorAll('.word > span'), { yPercent: 115, stagger: 0.035 }, 0.08)
      .from(card.querySelector('.chapter-kicker'), { opacity: 0, x: -16 }, 0.1)
      .from(card.querySelector('.chapter-text'), { opacity: 0, y: 18 }, 0.3)
      .from(card.querySelectorAll('.chapter-actions > *'), { opacity: 0, y: 14, stagger: 0.06 }, 0.4)
      .from(card.querySelector('.chapter-photo'), { clipPath: 'inset(0 0 100% 0 round 18px)', duration: 1.1 }, 0.25)
    ScrollTrigger.create({
      trigger: ch,
      start: 'top 62%',
      end: 'bottom 38%',
      onEnter: () => tl.timeScale(1).play(),
      onEnterBack: () => tl.timeScale(1).play(),
      onLeave: () => tl.timeScale(2.2).reverse(),
      onLeaveBack: () => tl.timeScale(2.2).reverse(),
    })
  })

  const outro = gsap.timeline({ scrollTrigger: { trigger: el.querySelector('.outro'), start: 'top 55%', toggleActions: 'play none none reverse' } })
  outro
    .from(q('.outro .word > span'), { yPercent: 115, stagger: 0.04, duration: 1, ease: 'expo.out' })
    .from(q('.outro-stat'), { opacity: 0, y: 30, stagger: 0.08, duration: 0.8, ease: 'expo.out' }, 0.3)
    .from(q('.outro-actions > *'), { opacity: 0, y: 16, stagger: 0.08, duration: 0.7, ease: 'expo.out' }, 0.5)

  gsap.to(q('.outro-inner'), {
    opacity: 0,
    scale: 0.96,
    y: -60,
    ease: 'none',
    scrollTrigger: { trigger: el.querySelector('.tv-stage'), start: 'top 90%', end: 'top 45%', scrub: true },
  })
})

function onResize() {
  measure()
  onScroll(window.scrollY)
}

onMounted(() => {
  measure()
  onScroll(window.scrollY)
  unsubscribe = subscribe(onScroll)
  window.addEventListener('resize', onResize)
  ScrollTrigger.addEventListener('refresh', onResize)
})

onBeforeUnmount(() => {
  unsubscribe?.()
  window.removeEventListener('resize', onResize)
  ScrollTrigger.removeEventListener('refresh', onResize)
  if (home.go === go) home.go = null
  ui.homeSolid = false
  sceneState.t = 0
  sceneState.active = true
})
</script>

<template>
  <div ref="root" class="page page-home">
    <HouseScene v-if="!fallback" @fallback="fallback = true" />
    <div v-else class="scene-fallback" aria-hidden="true" />

    <nav class="chapter-rail" :class="{ 'is-visible': activeChapter >= 0 }" aria-label="Scenarios">
      <button
        v-for="(chapter, i) in chapters"
        :key="chapter.id"
        type="button"
        class="rail-item"
        :class="{ 'is-active': activeChapter === i }"
        @click="goChapter(i)"
      >
        <span class="rail-label">{{ chapter.kicker }}</span>
        <span class="rail-dot" />
      </button>
    </nav>

    <main>
      <div id="story" ref="story" class="story">
        <section id="top" class="hero" data-shot="0">
          <div class="hero-halo" aria-hidden="true" />
          <div class="hero-inner">
            <h1 class="visually-hidden">HEX SPACE — modular storage systems and camping solutions</h1>
            <HeroLogo />
            <div class="hero-sub">
              <p class="hero-lede">{{ hero.lede }}</p>
              <div class="hero-actions">
                <button type="button" class="btn btn-primary" @click="go('story')">
                  See how it works
                  <PhArrowDown :size="18" weight="bold" />
                </button>
                <button type="button" class="btn btn-ghost" @click="go('catalog')">Catalog</button>
              </div>
            </div>
          </div>
          <div class="hero-cue" aria-hidden="true">
            <span>Scroll — the camera will show you the house</span>
            <i />
          </div>
        </section>

        <section
          v-for="(chapter, i) in chapters"
          :id="`chapter-${chapter.id}`"
          :key="chapter.id"
          class="chapter"
          :data-shot="i + 1"
        >
          <div class="chapter-stage">
            <article class="chapter-card" :class="i % 2 === 0 ? 'is-left' : 'is-right'">
              <div class="chapter-top">
                <span class="chapter-index-mask"><span class="chapter-index">{{ chapter.index }}</span></span>
                <span class="chapter-kicker">{{ chapter.kicker }}</span>
                <span class="chapter-progress" aria-hidden="true"><i /></span>
              </div>
              <h2 class="chapter-title">
                <span v-for="(w, k) in words(chapter.title)" :key="k" class="word"><span>{{ w }}</span></span>
              </h2>
              <p class="chapter-text">{{ chapter.text }}</p>
              <div class="chapter-actions">
                <button v-for="key in chapter.products" :key="key" type="button" class="chip chip-btn" @click="openProduct(key)">
                  <PhPlus :size="14" weight="bold" />
                  {{ products[key].title }}
                </button>
                <button type="button" class="chip chip-btn chip-solid" @click="build(chapter.id)">
                  Find a system
                  <PhArrowRight :size="14" weight="bold" />
                </button>
              </div>
              <img class="chapter-photo" :src="chapter.image" :alt="chapter.title" loading="lazy" />
            </article>
          </div>
        </section>

        <section class="outro" :data-shot="chapters.length + 1">
          <div class="outro-inner">
            <!-- <p class="eyebrow">One standard</p> -->
            <h2 class="outro-title">
              <span v-for="(w, k) in words('From the trunk to the nursery one modular system')" :key="k" class="word"><span>{{ w }}</span></span>
            </h2>
            <div class="outro-stats">
              <div v-for="[value, label] in outroStats" :key="label" class="outro-stat">
                <strong>{{ value }}</strong>
                <span>{{ label }}</span>
              </div>
            </div>
            <div class="outro-actions">
              <button type="button" class="btn btn-primary" @click="go('catalog')">View catalog <PhArrowRight :size="18" weight="bold" /></button>
              <button type="button" class="btn btn-ghost" @click="go('contacts')">Discuss a project</button>
            </div>
          </div>
        </section>

        <section id="catalog" class="tv-stage" :class="{ 'is-fallback': fallback }" aria-label="Catalog">
          <div class="tv-marker" :data-shot="chapters.length + 2" />
          <div ref="tvLayer" class="tv-layer">
            <div class="tv-screen" :class="{ 'is-open': fallback }" :inert="!fallback">
              <div class="tv-splash" aria-hidden="true">
                <CompanyMark class="tv-splash-logo" />
                <strong>HEX SPACE</strong>
              </div>
              <div class="tv-inner">
                <div class="tv-copy">
                  <!-- <p class="eyebrow tv-reveal" style="--i: 0">Catalog</p> -->
                  <h2 class="tv-title tv-reveal" style="--i: 1">Six categories, one standard</h2>
                  <p class="tv-lede tv-reveal" style="--i: 2">Modules are compatible with each other: start with a single cell and expand the system whenever you need to.</p>
                  <div class="tv-actions tv-reveal" style="--i: 3">
                    <RouterLink to="/catalog" class="btn btn-primary">
                      Full catalog
                      <PhArrowRight :size="18" weight="bold" />
                    </RouterLink>
                    <button type="button" class="btn tv-ghost" @click="go('builder')">Build in the configurator</button>
                  </div>
                </div>
                <div class="tv-grid">
                  <button
                    v-for="(cat, i) in categories"
                    :key="cat.id"
                    type="button"
                    class="tv-cat tv-reveal"
                    :style="{ '--i': i + 2 }"
                    @click="openCategory(cat)"
                  >
                    <img :src="cat.image" :alt="cat.title" loading="lazy" />
                    <span class="tv-cat-title">{{ cat.title }}</span>
                    <span class="tv-cat-arrow"><PhArrowUpRight :size="16" weight="bold" /></span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </section>

      </div>

      <div class="content">
        <CatalogSection @open="openProduct" />
      </div>

      <section class="voyage" aria-label="Off on a trip">
        <div class="voyage-hold" data-shot="browse" aria-hidden="true" />
        <div class="voyage-beat" data-shot="exit">
          <article class="voyage-card">
            <p class="voyage-kicker">Next</p>
            <h2>Leaving the screen</h2>
            <p>The catalog lets go and the camera is back in the yard. The car reverses out of the garage.</p>
          </article>
        </div>
        <div class="voyage-beat" data-shot="hitch">
          <article class="voyage-card">
            <p class="voyage-kicker">Hitching</p>
            <h2>Hitching up the caravan</h2>
            <p>Tow hitch locked, jockey wheel up. Inside the caravan is the same drawer standard as in the trunk.</p>
          </article>
        </div>
        <div class="voyage-beat voyage-beat-long" data-shot="drive">
          <article class="voyage-card">
            <p class="voyage-kicker">Route</p>
            <h2>Away from home</h2>
            <p>The modules are secured and stay quiet. The road leads past the fence to the forest at the foot of the ridge.</p>
          </article>
        </div>
        <div class="voyage-beat" data-shot="arrive">
          <article class="voyage-card">
            <p class="voyage-kicker">Arrival</p>
            <h2>Parking in the clearing</h2>
            <p>The car stops and the caravan lowers its stabilisers and levels itself.</p>
          </article>
        </div>
        <div class="voyage-beat" data-shot="site">
          <article class="voyage-card">
            <p class="voyage-kicker">Camp</p>
            <h2>The camp unfolds</h2>
            <p>Awning, door and step, modules from the storage chest, a table and a campfire. Everything that travelled in the boxes becomes a camp.</p>
          </article>
        </div>
        <div class="voyage-beat" data-shot="inside">
          <article class="voyage-card">
            <p class="voyage-kicker">Inside</p>
            <h2>A look inside</h2>
            <p>We remove a wall and look into the cabin: a sofa with a table, a kitchen by the window and a bed at the rear.</p>
          </article>
        </div>
        <div class="voyage-beat voyage-beat-last" data-shot="modules">
          <article class="voyage-card">
            <p class="voyage-kicker">Outside</p>
            <h2>What mounts on the side</h2>
            <p>A storage chest with drawers, an awning, a magnetic table, MOLLE panels and roof boxes. We build it for your caravan.</p>
            <button type="button" class="btn btn-primary" @click="buildCaravan">
              Build your expedition
              <PhArrowRight :size="18" weight="bold" />
            </button>
          </article>
        </div>
      </section>

      <div class="content">
        <BuilderSection :request="builderRequest" @open="openProduct" @order="order" />
        <UsesSection />
        <ProcessSection />
        <AdvantagesSection />
        <AboutSection />
        <FaqSection />
        <ServiceSection />
        <ContactSection />
      </div>
    </main>
  </div>
</template>
