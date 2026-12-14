<script setup>
import { computed, ref } from 'vue'
import { PhTruck, PhCreditCard, PhShieldCheck, PhCheck } from '@phosphor-icons/vue'
import { service } from '../data/content.js'

const icons = { delivery: PhTruck, payment: PhCreditCard, warranty: PhShieldCheck }
const active = ref(service[0].id)
const current = computed(() => service.find((s) => s.id === active.value))
</script>

<template>
  <section id="service" class="section section-soft">
    <div class="wrap">
      <header class="section-head">
        <!-- <p class="eyebrow" data-reveal>Service</p> -->
        <h2 class="section-title" data-split>Delivery, payment and warranty</h2>
      </header>
      <div class="tabs" role="tablist" data-reveal>
        <button
          v-for="s in service"
          :key="s.id"
          type="button"
          role="tab"
          class="tab"
          :class="{ 'is-active': active === s.id }"
          :aria-selected="active === s.id"
          @click="active = s.id"
        >
          <component :is="icons[s.id]" :size="20" weight="duotone" />
          {{ s.title }}
        </button>
      </div>
      <Transition name="swap" mode="out-in">
        <div :key="current.id" class="service-panel" role="tabpanel">
          <p class="service-lede">{{ current.lede }}</p>
          <div class="service-blocks">
            <div v-for="block in current.blocks" :key="block.title" class="service-block">
              <h3>{{ block.title }}</h3>
              <ul class="feature-list">
                <li v-for="item in block.items" :key="item"><PhCheck :size="16" weight="bold" />{{ item }}</li>
              </ul>
            </div>
          </div>
          <ol v-if="current.flow" class="flow">
            <li v-for="([title, text], i) in current.flow" :key="title">
              <span class="flow-num">{{ i + 1 }}</span>
              <strong>{{ title }}</strong>
              <p>{{ text }}</p>
            </li>
          </ol>
          <p class="service-note">{{ current.note }}</p>
        </div>
      </Transition>
    </div>
  </section>
</template>
