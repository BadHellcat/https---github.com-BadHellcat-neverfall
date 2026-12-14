<script setup>
import { contacts } from '../data/content.js'

const emit = defineEmits(['legal', 'go'])
const year = new Date().getFullYear()

const pages = [
  ['/', 'Home'],
  ['/catalog', 'Catalog'],
  ['/about', 'About us'],
  ['/contacts', 'Contacts'],
]
</script>

<template>
  <footer class="footer">
    <div class="wrap footer-inner">
      <img src="/media/logo-light.svg" alt="HEX SPACE" class="footer-logo" width="180" height="52" loading="lazy" />
      <nav class="footer-pages" aria-label="Sections">
        <RouterLink v-for="[to, label] in pages" :key="to" :to="to">{{ label }}</RouterLink>
      </nav>
      <nav class="footer-links" aria-label="Documents">
        <button type="button" class="link" @click="emit('legal', 'offer')">Public offer</button>
        <button type="button" class="link" @click="emit('legal', 'privacy')">Privacy policy</button>
        <button type="button" class="link" @click="emit('go', 'service')">Delivery and payment</button>
      </nav>
      <div class="footer-contacts">
        <a :href="contacts.phones[0].href">{{ contacts.phones[0].label }}</a>
        <a :href="`mailto:${contacts.email}`">{{ contacts.email }}</a>
      </div>
      <p class="footer-copy">© {{ year }} HEX SPACE. Modular storage systems and camping solutions.</p>
    </div>
  </footer>
</template>
