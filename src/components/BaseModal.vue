<script setup>
import { nextTick, onBeforeUnmount, ref, watch } from 'vue'
import { PhX } from '@phosphor-icons/vue'

const props = defineProps({
  open: { type: Boolean, default: false },
  label: { type: String, default: '' },
  wide: { type: Boolean, default: false },
})
const emit = defineEmits(['close'])

const panel = ref(null)
let lastFocus = null

function onKey(e) {
  if (e.key === 'Escape') emit('close')
}

watch(
  () => props.open,
  async (open) => {
    if (open) {
      lastFocus = document.activeElement
      window.addEventListener('keydown', onKey)
      document.documentElement.classList.add('is-locked')
      await nextTick()
      panel.value?.focus()
    } else {
      window.removeEventListener('keydown', onKey)
      document.documentElement.classList.remove('is-locked')
      lastFocus?.focus?.()
    }
  },
)

onBeforeUnmount(() => {
  window.removeEventListener('keydown', onKey)
  document.documentElement.classList.remove('is-locked')
})
</script>

<template>
  <Teleport to="body">
    <Transition name="modal">
      <div v-if="open" class="modal" @click.self="emit('close')">
        <div ref="panel" class="modal-panel" :class="{ 'is-wide': wide }" role="dialog" aria-modal="true" :aria-label="label" tabindex="-1" data-lenis-prevent>
          <button type="button" class="modal-close" aria-label="Close" @click="emit('close')">
            <PhX :size="20" weight="bold" />
          </button>
          <slot />
        </div>
      </div>
    </Transition>
  </Teleport>
</template>
