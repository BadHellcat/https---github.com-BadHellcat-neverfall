<script setup>
import { PhCheck, PhArrowRight } from '@phosphor-icons/vue'
import BaseModal from './BaseModal.vue'

defineProps({ product: { type: Object, default: null } })
const emit = defineEmits(['close', 'order'])
</script>

<template>
  <BaseModal :open="!!product" :label="product?.title" wide @close="emit('close')">
    <article v-if="product" class="product-detail">
      <div class="product-detail-media">
        <img :src="product.image" :alt="product.title" loading="lazy" />
        <span class="badge">{{ product.badge }}</span>
      </div>
      <div class="product-detail-body">
        <p class="eyebrow">{{ product.lede }}</p>
        <h3 class="product-detail-title">{{ product.title }}</h3>
        <div class="price-row">
          <strong class="price">{{ product.price }}</strong>
          <s v-if="product.oldPrice" class="price-old">{{ product.oldPrice }}</s>
          <span v-if="product.sale" class="price-sale">{{ product.sale }}</span>
        </div>
        <p class="product-detail-text">{{ product.text }}</p>
        <p v-if="product.note" class="product-note">{{ product.note }}</p>
        <dl v-if="product.specs.length" class="specs">
          <div v-for="[k, v] in product.specs" :key="k" class="spec-row">
            <dt>{{ k }}</dt>
            <dd>{{ v }}</dd>
          </div>
        </dl>
        <ul class="feature-list">
          <li v-for="f in product.features" :key="f">
            <PhCheck :size="16" weight="bold" />
            {{ f }}
          </li>
        </ul>
        <button type="button" class="btn btn-primary" @click="emit('order', product)">
          Request a quote
          <PhArrowRight :size="18" weight="bold" />
        </button>
      </div>
    </article>
  </BaseModal>
</template>
