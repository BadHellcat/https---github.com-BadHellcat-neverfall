<script setup>
import { PhArrowUpRight } from '@phosphor-icons/vue'
import { productOrder, products } from '../data/content.js'

const emit = defineEmits(['open'])
</script>

<template>
  <section id="products" class="section">
    <div class="wrap">
      <header class="section-head section-head-row section-head-first">
        <h2 class="section-title" data-split>Popular items</h2>
        <div class="section-head-side" data-reveal>
          <p class="section-lede">Click a card to see the specifications.</p>
          <RouterLink to="/catalog" class="btn btn-ghost btn-sm">
            Full catalog
            <PhArrowUpRight :size="16" weight="bold" />
          </RouterLink>
        </div>
      </header>

      <div class="product-grid">
        <button v-for="key in productOrder" :key="key" type="button" class="product-card" data-reveal @click="emit('open', key)">
          <span class="product-media">
            <img :src="products[key].image" :alt="products[key].title" loading="lazy" />
            <span class="badge">{{ products[key].badge }}</span>
            <span v-if="products[key].sale" class="badge badge-sale">{{ products[key].sale }}</span>
          </span>
          <span class="product-body">
            <span class="product-title">{{ products[key].title }}</span>
            <span class="product-lede">{{ products[key].lede }}</span>
            <span class="price-row">
              <strong class="price">{{ products[key].price }}</strong>
              <s v-if="products[key].oldPrice" class="price-old">{{ products[key].oldPrice }}</s>
            </span>
          </span>
        </button>
      </div>
    </div>
  </section>
</template>
