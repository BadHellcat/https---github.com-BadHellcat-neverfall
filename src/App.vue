<script setup>
import { computed, nextTick, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

import SiteHeader from './components/SiteHeader.vue'
import ProductModal from './components/ProductModal.vue'
import LegalModal from './components/LegalModal.vue'
import PageCurtain from './components/PageCurtain.vue'
import StartScreen from './components/StartScreen.vue'
import SiteFooter from './sections/SiteFooter.vue'

import { initScroll, jump, onScroll, reduced, startScroll, stopScroll } from './lib/scroll.js'
import { home, ui } from './lib/ui.js'
import { go, order } from './lib/nav.js'

if (!reduced) document.documentElement.classList.add('motion')

const route = useRoute()
const router = useRouter()
const curtain = ref(null)

const scrolled = ref(false)
const headerHidden = ref(false)
const progress = ref(0)
let lastY = 0

const headerSolid = computed(() => (route.name === 'home' ? ui.homeSolid : scrolled.value))

onScroll((y) => {
  scrolled.value = y > 40
  headerHidden.value = y > 160 && y > lastY + 2 ? true : y < lastY - 2 ? false : headerHidden.value
  lastY = y
  const max = document.documentElement.scrollHeight - window.innerHeight
  progress.value = max > 0 ? y / max : 0
})

router.beforeEach(async (to, from) => {
  if (!from.name || to.path === from.path) return true
  await curtain.value?.cover(to.meta.label)
  return true
})

router.afterEach(async (to, from, failure) => {
  document.title = to.meta.title || document.title
  if (failure) return curtain.value?.reveal()
  if (!from.name) return
  if (to.path === from.path) {
    if (to.hash) home.go?.(to.hash.slice(1))
    return
  }
  await nextTick()
  await new Promise((r) => requestAnimationFrame(r))
  ScrollTrigger.refresh()
  headerHidden.value = false
  if (to.hash && home.go) home.go(to.hash.slice(1), { immediate: true })
  else jump(0)
  curtain.value?.reveal()
})

watch(
  () => !!(ui.product || ui.legal),
  (locked) => (locked ? stopScroll() : startScroll()),
)

function orderProduct(p) {
  ui.product = null
  nextTick(() => order(`Interested in: ${p.title}`))
}

onMounted(async () => {
  ScrollTrigger.clearScrollMemory()
  initScroll()
  if (ui.boot) {
    stopScroll()
    document.documentElement.classList.add('is-locked')
  }
  await router.isReady()
  if (route.hash && home.go) {
    await nextTick()
    setTimeout(() => home.go?.(route.hash.slice(1), { immediate: true }), 120)
  } else jump(0)
  window.addEventListener('load', () => {
    ScrollTrigger.clearScrollMemory()
    const y = window.scrollY
    ScrollTrigger.refresh()
    if (!route.hash && y < 8) jump(0)
  })
})
</script>

<template>
  <SiteHeader :solid="headerSolid" :hidden="headerHidden" :progress="progress" :route-name="route.name" @go="go" />

  <RouterView v-slot="{ Component }">
    <component :is="Component" :key="route.path" />
  </RouterView>

  <SiteFooter @legal="ui.legal = $event" @go="go" />

  <ProductModal :product="ui.product" @close="ui.product = null" @order="orderProduct" />
  <LegalModal :doc="ui.legal" @close="ui.legal = ''" />
  <PageCurtain ref="curtain" />
  <StartScreen />
</template>
