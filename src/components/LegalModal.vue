<script setup>
import { computed } from 'vue'
import BaseModal from './BaseModal.vue'
import { legal } from '../data/legal.js'

const props = defineProps({ doc: { type: String, default: '' } })
const emit = defineEmits(['close'])

const data = computed(() => (props.doc ? legal[props.doc] : null))
</script>

<template>
  <BaseModal :open="!!data" :label="data?.title" @close="emit('close')">
    <article v-if="data" class="legal">
      <p class="eyebrow">Version dated {{ data.updated }}</p>
      <h3 class="legal-title">{{ data.title }}</h3>
      <section v-for="([title, paragraphs], i) in data.sections" :key="title" class="legal-section">
        <h4>{{ i + 1 }}. {{ title }}</h4>
        <p v-for="(p, j) in paragraphs" :key="j">{{ p }}</p>
      </section>
    </article>
  </BaseModal>
</template>
