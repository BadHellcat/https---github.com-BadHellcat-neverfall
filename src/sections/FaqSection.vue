<script setup>
import { ref } from 'vue'
import { PhPlus } from '@phosphor-icons/vue'
import { faq } from '../data/content.js'

const open = ref(0)
</script>

<template>
  <section class="section">
    <div class="wrap faq-wrap">
      <header class="section-head">
        <!-- <p class="eyebrow" data-reveal>Questions</p> -->
        <h2 class="section-title" data-split>Frequently asked questions</h2>
      </header>
      <div class="faq">
        <div v-for="(item, i) in faq" :key="item.q" class="faq-item" :class="{ 'is-open': open === i }" data-reveal>
          <button type="button" class="faq-q" :aria-expanded="open === i" :aria-controls="`faq-${i}`" @click="open = open === i ? -1 : i">
            <span>{{ item.q }}</span>
            <PhPlus :size="20" weight="bold" class="faq-icon" />
          </button>
          <div :id="`faq-${i}`" class="faq-a" role="region">
            <div class="faq-a-inner"><p>{{ item.a }}</p></div>
          </div>
        </div>
      </div>
    </div>
  </section>
</template>
