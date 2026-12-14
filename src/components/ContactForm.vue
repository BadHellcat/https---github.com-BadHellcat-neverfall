<script setup>
import { reactive, ref, watch } from 'vue'
import { PhArrowRight, PhCheckCircle } from '@phosphor-icons/vue'

import { contacts } from '../data/content.js'
import { ui } from '../lib/ui.js'

const form = reactive({ name: '', phone: '', task: '', consent: false })
const errors = reactive({ name: '', phone: '', consent: '' })
const sent = ref(false)

watch(
  () => ui.preset,
  (v) => {
    if (!v) return
    form.task = v
    sent.value = false
    ui.preset = ''
  },
  { immediate: true },
)

function validate() {
  errors.name = form.name.trim().length < 2 ? 'What should we call you?' : ''
  errors.phone = form.phone.replace(/\D/g, '').length < 7 ? 'Enter your phone number so we can call you back' : ''
  errors.consent = form.consent ? '' : 'Consent to data processing is required'
  return !errors.name && !errors.phone && !errors.consent
}

function submit() {
  if (!validate()) return
  const body = `Name: ${form.name}\nPhone: ${form.phone}\nTask: ${form.task || '—'}`
  window.location.href = `mailto:${contacts.email}?subject=${encodeURIComponent('Request from the HEX SPACE website')}&body=${encodeURIComponent(body)}`
  sent.value = true
}
</script>

<template>
  <form class="contact-form" novalidate @submit.prevent="submit">
    <Transition name="swap" mode="out-in">
      <div v-if="sent" key="ok" class="form-done">
        <PhCheckCircle :size="44" weight="duotone" />
        <h3>Email prepared</h3>
        <p>Send it from your email client — we will reply within one working day. Or call: {{ contacts.phones[0].label }}.</p>
        <button type="button" class="btn btn-ghost" @click="sent = false">Fill in again</button>
      </div>
      <div v-else key="form" class="form-fields">
        <label class="field">
          <span>Name</span>
          <input v-model="form.name" type="text" name="name" autocomplete="name" placeholder="John" :aria-invalid="!!errors.name" />
          <small v-if="errors.name" class="field-error">{{ errors.name }}</small>
        </label>
        <label class="field">
          <span>Phone</span>
          <input v-model="form.phone" type="tel" name="phone" autocomplete="tel" placeholder="+00 000 000 0000" :aria-invalid="!!errors.phone" />
          <small v-if="errors.phone" class="field-error">{{ errors.phone }}</small>
        </label>
        <label class="field">
          <span>Task</span>
          <textarea
            v-model="form.task"
            name="task"
            :rows="Math.min(10, Math.max(4, form.task.split('\n').length + 1))"
            placeholder="For example: a storage system for a 4×6 m garage"
          />
        </label>
        <label class="check">
          <input v-model="form.consent" type="checkbox" />
          <span>I agree to the <button type="button" class="link" @click="ui.legal = 'privacy'">privacy policy</button></span>
        </label>
        <small v-if="errors.consent" class="field-error">{{ errors.consent }}</small>
        <button type="submit" class="btn btn-primary btn-block">
          Send request
          <PhArrowRight :size="18" weight="bold" />
        </button>
      </div>
    </Transition>
  </form>
</template>
