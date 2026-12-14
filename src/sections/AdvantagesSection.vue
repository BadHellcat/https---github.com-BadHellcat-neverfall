<script setup>
import { PhFactory, PhCompass, PhShieldCheck, PhBuildings } from '@phosphor-icons/vue'
import { advantages } from '../data/content.js'

const icons = [PhFactory, PhCompass, PhShieldCheck, PhBuildings]
</script>

<template>
  <section class="section section-dark">
    <div class="hex-field" aria-hidden="true" />
    <div class="wrap">
      <header class="section-head">
        <!-- <p class="eyebrow eyebrow-light" data-reveal>Why HEX</p> -->
        <h2 class="section-title" data-split>We make it ourselves — we stand behind it</h2>
      </header>
      <div class="adv-grid">
        <article v-for="(item, i) in advantages" :key="item.title" class="adv-card" data-reveal>
          <component :is="icons[i]" :size="30" weight="duotone" />
          <h3>{{ item.title }}</h3>
          <p>{{ item.text }}</p>
        </article>
      </div>
    </div>
  </section>
</template>
