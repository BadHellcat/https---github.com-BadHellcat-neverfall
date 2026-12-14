<script setup>
import { PhMapPin, PhClock, PhEnvelopeSimple, PhPhone, PhArrowUpRight } from '@phosphor-icons/vue'

import ContactForm from '../components/ContactForm.vue'
import { about, contacts } from '../data/content.js'
</script>

<template>
  <section id="contacts" class="section">
    <div class="wrap contact-grid">
      <div class="contact-info">
        <!-- <p class="eyebrow" data-reveal>Contacts</p> -->
        <h2 class="section-title" data-split>Tell us about your task — we will propose a solution</h2>
        <p class="section-lede" data-reveal>{{ about.showroom }}</p>
        <ul class="contact-list" data-reveal>
          <li>
            <PhPhone :size="20" weight="duotone" />
            <span>
              <a v-for="p in contacts.phones" :key="p.href" :href="p.href">{{ p.label }}</a>
            </span>
          </li>
          <li><PhEnvelopeSimple :size="20" weight="duotone" /><a :href="`mailto:${contacts.email}`">{{ contacts.email }}</a></li>
          <li><PhMapPin :size="20" weight="duotone" /><a :href="contacts.map || undefined" target="_blank" rel="noopener">{{ contacts.address }}</a></li>
          <li><PhClock :size="20" weight="duotone" /><span>{{ contacts.hours }}<small>{{ contacts.dayOff }}</small></span></li>
        </ul>
        <div class="social-row" data-reveal>
          <a v-for="s in contacts.social" :key="s.label" :href="s.href" target="_blank" rel="noopener" class="chip chip-link">{{ s.label }}</a>
          <img :src="contacts.qr" alt="QR code for contact" class="qr" loading="lazy" width="88" height="88" />
        </div>
        <RouterLink to="/contacts" class="more-link" data-reveal>
          All contacts and map
          <PhArrowUpRight :size="16" weight="bold" />
        </RouterLink>
      </div>

      <div data-reveal>
        <ContactForm />
      </div>
    </div>
  </section>
</template>
