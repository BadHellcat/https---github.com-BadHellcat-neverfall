<script setup>
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { PhArrowRight, PhPhone } from '@phosphor-icons/vue'
import { contacts, productOrder } from '../data/content.js'
import { directions } from '../data/pages.js'
import { startScroll, stopScroll } from '../lib/scroll.js'

const props = defineProps({
  solid: { type: Boolean, default: false },
  hidden: { type: Boolean, default: false },
  progress: { type: Number, default: 0 },
  routeName: { type: [String, Symbol], default: '' },
})
const emit = defineEmits(['go'])

const open = ref(false)
const route = useRoute()
const router = useRouter()

const company = [
  { id: 'about', label: 'About' },
  { id: 'process', label: 'Production' },
  { id: 'contacts', label: 'Contacts' },
]
const buyer = [
  { id: 'service', label: 'Delivery' },
  { id: 'service', label: 'Payment' },
  { id: 'service', label: 'Warranty' },
]

watch(open, (v) => (v ? stopScroll() : startScroll()))
watch(() => route.fullPath, () => (open.value = false))

function go(id) {
  open.value = false
  emit('go', id)
}

function openCatalog(id) {
  open.value = false
  const current = route.query.cat || 'all'
  const next = id || 'all'
  if (route.path === '/catalog' && current === next) return
  router.push(next === 'all' ? '/catalog' : { path: '/catalog', query: { cat: id } })
}

function onKey(e) {
  if (e.key === 'Escape') open.value = false
}

onMounted(() => window.addEventListener('keydown', onKey))
onBeforeUnmount(() => {
  window.removeEventListener('keydown', onKey)
  if (open.value) startScroll()
})
</script>

<template>
  <header class="site-header" :class="{ 'is-solid': solid && !open, 'is-hidden': hidden && !open, 'is-open': open }">
    <div class="site-header-inner">
      <a href="/" class="site-brand" aria-label="HEX SPACE — home" @click.prevent="go('top')">
        <img :src="open ? '/media/logo-light.svg' : '/media/logo-dark.svg'" alt="HEX SPACE" width="150" height="44" />
      </a>
      <div class="site-actions">
        <a class="site-phone" :href="contacts.phones[0].href">
          <PhPhone :size="16" weight="bold" />
          <span>{{ contacts.phones[0].label }}</span>
        </a>
        <button type="button" class="btn btn-primary btn-sm" @click="go('contacts')">Discuss a project</button>
        <button
          type="button"
          class="site-burger"
          :aria-expanded="open"
          aria-controls="site-menu"
          :aria-label="open ? 'Close menu' : 'Menu'"
          @click="open = !open"
        >
          <span />
          <span />
        </button>
      </div>
    </div>
    <div class="site-progress" :style="{ transform: `scaleX(${progress})` }" />
  </header>

  <Transition name="menu-fade">
    <div v-if="open" id="site-menu" class="site-menu" role="dialog" aria-modal="true" aria-label="Main menu">
      <div class="site-menu-atmosphere" aria-hidden="true">
        <svg class="site-menu-hex" viewBox="-60 -60 120 120">
          <polygon points="0,-52 45,-26 45,26 0,52 -45,26 -45,-26" />
        </svg>
      </div>
      <div class="site-menu-shell">
        <div class="site-menu-body">
          <div class="site-menu-col site-menu-col-catalog">
            <a href="/catalog" class="site-menu-heading" @click.prevent="openCatalog()">
              <span class="site-menu-title">Catalog</span>
              <span class="site-menu-badge">{{ productOrder.length }} items</span>
            </a>
            <div class="site-menu-list">
              <a
                v-for="d in directions"
                :key="d.id"
                :href="`/catalog?cat=${d.id}`"
                class="site-menu-item"
                :class="{ 'is-current': route.path === '/catalog' && route.query.cat === d.id }"
                @click.prevent="openCatalog(d.id)"
              >
                <span>{{ d.title }}</span>
                <PhArrowRight class="site-menu-arrow" :size="14" weight="bold" />
              </a>
            </div>
          </div>

          <div class="site-menu-col site-menu-col-company">
            <p class="site-menu-kicker">Company</p>
            <div class="site-menu-list">
              <a
                v-for="link in company"
                :key="link.label"
                :href="link.id === 'about' ? '/about' : link.id === 'contacts' ? '/contacts' : `/#${link.id}`"
                class="site-menu-item"
                :class="{ 'is-current': link.id === routeName }"
                @click.prevent="go(link.id)"
              >
                <span>{{ link.label }}</span>
              </a>
            </div>
          </div>

          <div class="site-menu-col site-menu-col-buyer">
            <p class="site-menu-kicker">For buyers</p>
            <div class="site-menu-list">
              <a v-for="link in buyer" :key="link.label" href="/#service" class="site-menu-item" @click.prevent="go(link.id)">
                <span>{{ link.label }}</span>
              </a>
            </div>
          </div>

          <a href="/contacts" class="site-menu-destination" @click.prevent="go('contacts')">
            <span class="site-menu-title">Contacts</span>
            <span class="site-menu-badge">[Your city]</span>
          </a>

          <aside class="site-menu-aside">
            <div>
              <p class="site-menu-aside-label">Phone</p>
              <a v-for="p in contacts.phones" :key="p.href" :href="p.href" class="site-menu-phone">{{ p.label }}</a>
              <p class="site-menu-note">{{ contacts.hours }}</p>
            </div>
            <div>
              <p class="site-menu-aside-label">Email</p>
              <a :href="`mailto:${contacts.email}`" class="site-menu-email">{{ contacts.email }}</a>
            </div>
            <div class="site-menu-socials">
              <a v-for="s in contacts.social" :key="s.label" :href="s.href" target="_blank" rel="noopener" class="site-menu-social">
                {{ s.label }}
              </a>
            </div>
            <button type="button" class="site-menu-cta" @click="go('contacts')">
              Send a request
              <span><PhArrowRight :size="14" weight="bold" /></span>
            </button>
          </aside>
        </div>
      </div>
    </div>
  </Transition>
</template>
