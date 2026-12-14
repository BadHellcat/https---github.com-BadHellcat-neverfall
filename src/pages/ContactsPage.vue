<script setup>
import { computed, onBeforeUnmount, ref } from 'vue'
import gsap from 'gsap'
import {
  PhArrowRight,
  PhArrowUpRight,
  PhCheck,
  PhClock,
  PhCopy,
  PhEnvelopeSimple,
  PhMapPin,
  PhNavigationArrow,
  PhPhone,
} from '@phosphor-icons/vue'

import ContactForm from '../components/ContactForm.vue'
import { about, contacts } from '../data/content.js'
import { mapWidget, nextSteps } from '../data/pages.js'
import { splitChars, splitWords, usePageMotion } from '../lib/motion.js'

const root = ref(null)
const toast = ref('')
const mapReady = ref(false)
let toastTimer = 0

function officeNow() {
  const parts = new Intl.DateTimeFormat('en-US', { timeZone: contacts.timeZone, weekday: 'short', hour: 'numeric', hour12: false }).formatToParts(new Date())
  const day = parts.find((p) => p.type === 'weekday')?.value || ''
  const hour = Number(parts.find((p) => p.type === 'hour')?.value || 0)
  return { day, hour }
}

const status = computed(() => {
  const { day, hour } = officeNow()
  const open = !/sun/i.test(day) && hour >= 9 && hour < 20
  return open
    ? { open, text: 'We are open now — we reply quickly' }
    : { open, text: 'We are closed now — we will reply in the morning' }
})

async function copy(text, label) {
  try {
    await navigator.clipboard.writeText(text)
    toast.value = `${label} copied`
  } catch {
    toast.value = 'Could not copy'
  }
  clearTimeout(toastTimer)
  toastTimer = setTimeout(() => (toast.value = ''), 2000)
}

usePageMotion(root, ({ el, delay, reduced: still }) => {
  if (still) return
  const intro = gsap.timeline({ delay })
  intro
    .from(splitWords(el.querySelector('.page-title')), { yPercent: 118, rotate: 4, duration: 1.1, ease: 'expo.out', stagger: 0.06 })
    .from(el.querySelectorAll('.hero-in'), { opacity: 0, y: 24, duration: 0.9, ease: 'expo.out', stagger: 0.08 }, 0.25)
    .from(splitChars(el.querySelector('.ct-phone-big')), { yPercent: 110, opacity: 0, duration: 0.85, ease: 'expo.out', stagger: 0.028 }, 0.35)
    .fromTo(el.querySelectorAll('.ct-card'), { y: 70, opacity: 0 }, { y: 0, opacity: 1, duration: 1, ease: 'expo.out', stagger: 0.09, overwrite: 'auto' }, 0.5)
    .fromTo(el.querySelectorAll('.ct-hero-hex polygon'), { strokeDashoffset: 900 }, { strokeDashoffset: 0, duration: 1.8, ease: 'power2.inOut', stagger: 0.1 }, 0)

  gsap.to(el.querySelectorAll('.ct-hero-hex g'), {
    rotation: (i) => (i % 2 ? -28 : 22),
    transformOrigin: '50% 50%',
    ease: 'none',
    scrollTrigger: { trigger: el.querySelector('.ct-hero'), start: 'top top', end: 'bottom top', scrub: true },
  })

  gsap.from(el.querySelectorAll('.ct-step'), {
    y: 40,
    opacity: 0,
    duration: 0.9,
    ease: 'expo.out',
    stagger: 0.12,
    scrollTrigger: { trigger: el.querySelector('.ct-steps'), start: 'top 85%', once: true },
  })
  gsap.fromTo(el.querySelector('.ct-steps-line i'), { scaleY: 0 }, {
    scaleY: 1,
    ease: 'none',
    scrollTrigger: { trigger: el.querySelector('.ct-steps'), start: 'top 75%', end: 'bottom 60%', scrub: true },
  })

  const map = el.querySelector('.ct-map')
  gsap.fromTo(map, { clipPath: 'inset(12% 12% 12% 12% round 40px)' }, {
    clipPath: 'inset(0% 0% 0% 0% round 28px)',
    ease: 'none',
    scrollTrigger: { trigger: map, start: 'top 95%', end: 'top 35%', scrub: true },
  })
  gsap.from(el.querySelector('.ct-map-card'), {
    y: 60,
    opacity: 0,
    duration: 1,
    ease: 'expo.out',
    scrollTrigger: { trigger: map, start: 'top 60%', once: true },
  })
})

onBeforeUnmount(() => clearTimeout(toastTimer))
</script>

<template>
  <div ref="root" class="page page-contacts">
    <section class="page-hero ct-hero">
      <svg class="page-hex ct-hero-hex" viewBox="0 0 1200 700" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <g><polygon points="1040,70 1160,140 1160,280 1040,350 920,280 920,140" /></g>
        <g><polygon points="90,380 190,438 190,554 90,612 -10,554 -10,438" /></g>
        <g><polygon points="620,500 680,535 680,605 620,640 560,605 560,535" /></g>
      </svg>
      <div class="wrap">
        <!-- <p class="eyebrow hero-in">Contacts</p> -->
        <h1 class="page-title page-title-md">Let us discuss your task</h1>
        <p class="page-lede hero-in">{{ about.showroom }}</p>

        <div class="ct-hero-row">
          <a :href="contacts.phones[0].href" class="ct-phone-big" data-magnetic>{{ contacts.phones[0].label }}</a>
          <p class="ct-status hero-in" :class="{ 'is-open': status.open }">
            <i />
            {{ status.text }}
          </p>
        </div>

        <div class="ct-cards">
          <article class="ct-card">
            <PhPhone :size="22" weight="duotone" />
            <span class="ct-card-label">Phone</span>
            <a v-for="p in contacts.phones" :key="p.href" :href="p.href" class="ct-card-value">{{ p.label }}</a>
            <button type="button" class="ct-copy" aria-label="Copy phone number" @click="copy(contacts.phones[0].label, 'Phone')">
              <PhCopy :size="16" weight="bold" />
            </button>
          </article>
          <article class="ct-card">
            <PhEnvelopeSimple :size="22" weight="duotone" />
            <span class="ct-card-label">Email</span>
            <a :href="`mailto:${contacts.email}`" class="ct-card-value">{{ contacts.email }}</a>
            <button type="button" class="ct-copy" aria-label="Copy email" @click="copy(contacts.email, 'Email')">
              <PhCopy :size="16" weight="bold" />
            </button>
          </article>
          <article class="ct-card">
            <PhMapPin :size="22" weight="duotone" />
            <span class="ct-card-label">Showroom</span>
            <a :href="contacts.map || undefined" target="_blank" rel="noopener" class="ct-card-value ct-card-small">{{ contacts.address }}</a>
            <button type="button" class="ct-copy" aria-label="Copy address" @click="copy(contacts.address, 'Address')">
              <PhCopy :size="16" weight="bold" />
            </button>
          </article>
          <article class="ct-card">
            <PhClock :size="22" weight="duotone" />
            <span class="ct-card-label">Opening hours</span>
            <span class="ct-card-value">{{ contacts.hours }}</span>
            <small>{{ contacts.dayOff }}</small>
          </article>
        </div>

        <div class="ct-social hero-in">
          <a v-for="s in contacts.social" :key="s.label" :href="s.href" target="_blank" rel="noopener" class="ct-social-link">
            {{ s.label }}
            <PhArrowUpRight :size="16" weight="bold" />
          </a>
          <div v-if="contacts.qr" class="ct-qr">
            <img :src="contacts.qr" alt="QR code for contact" width="72" height="72" loading="lazy" />
            <span>Point your camera to message us</span>
          </div>
        </div>
      </div>
    </section>

    <section class="section section-soft ct-form-section">
      <div class="wrap ct-form-grid">
        <div>
          <!-- <p class="eyebrow" data-reveal>Request</p> -->
          <h2 class="section-title" data-split>Tell us about your task — we will propose a solution</h2>
          <p class="section-lede" data-reveal>Describe in your own words what you need. You can include dimensions or a link to a similar product.</p>
          <div class="ct-steps">
            <span class="ct-steps-line" aria-hidden="true"><i /></span>
            <ol>
              <li v-for="(s, i) in nextSteps" :key="s.title" class="ct-step">
                <span>{{ i + 1 }}</span>
                <strong>{{ s.title }}</strong>
                <p>{{ s.text }}</p>
              </li>
            </ol>
          </div>
        </div>
        <div id="contact-form" data-reveal>
          <ContactForm />
        </div>
      </div>
    </section>

    <section v-if="mapWidget" class="section ct-map-section">
      <div class="wrap">
        <header class="section-head section-head-row section-head-first">
          <h2 class="section-title" data-split>How to find us</h2>
          <a :href="contacts.map || undefined" target="_blank" rel="noopener" class="btn btn-ghost btn-sm" data-reveal v-if="contacts.map">
            <PhNavigationArrow :size="16" weight="bold" />
            Open in maps
          </a>
        </header>
        <div class="ct-map">
          <iframe
            v-if="mapWidget" :src="mapWidget"
            title="HEX SPACE on the map"
            loading="lazy"
            allowfullscreen
            referrerpolicy="no-referrer-when-downgrade"
            :class="{ 'is-ready': mapReady }"
            @load="mapReady = true"
          />
          <div class="ct-map-card">
            <strong>HEX SPACE showroom</strong>
            <span>{{ contacts.address }}</span>
            <span>{{ contacts.hours }} · by appointment</span>
            <a :href="contacts.phones[0].href" class="btn btn-primary btn-sm">
              Book a visit
              <PhArrowRight :size="16" weight="bold" />
            </a>
          </div>
        </div>
      </div>
    </section>

    <Transition name="toast">
      <div v-if="toast" class="ct-toast" role="status">
        <PhCheck :size="16" weight="bold" />
        {{ toast }}
      </div>
    </Transition>
  </div>
</template>
