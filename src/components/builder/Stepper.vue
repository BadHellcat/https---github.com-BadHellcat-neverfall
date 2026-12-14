<script setup>
import { PhMinus, PhPlus } from '@phosphor-icons/vue'

const props = defineProps({
  modelValue: { type: Number, required: true },
  min: { type: Number, default: 1 },
  max: { type: Number, default: 99 },
  label: { type: String, default: '' },
})
const emit = defineEmits(['update:modelValue'])

const set = (v) => emit('update:modelValue', Math.min(props.max, Math.max(props.min, v)))
</script>

<template>
  <div class="bld-stepper">
    <button type="button" :aria-label="`${label}: decrease`" :disabled="modelValue <= min" @click="set(modelValue - 1)">
      <PhMinus :size="14" weight="bold" />
    </button>
    <output><slot>{{ modelValue }}</slot></output>
    <button type="button" :aria-label="`${label}: increase`" :disabled="modelValue >= max" @click="set(modelValue + 1)">
      <PhPlus :size="14" weight="bold" />
    </button>
  </div>
</template>
