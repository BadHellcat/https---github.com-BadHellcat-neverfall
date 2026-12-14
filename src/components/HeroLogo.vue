<script setup>
import { onBeforeUnmount, onMounted, ref } from 'vue'
import gsap from 'gsap'
import logoRaw from '../assets/logo-dark.svg?raw'
import { introDelay, waitForBoot } from '../lib/motion.js'

const props = defineProps({ delay: { type: Number, default: 0.2 } })

const host = ref(null)
const markup = logoRaw.replace(/<\?xml[^>]*>/, '').replace(/id="[^"]*"/, '').replace(/data-name="[^"]*"/, '')
let tl

onMounted(async () => {
  const svg = host.value.querySelector('svg')
  svg.setAttribute('role', 'img')
  svg.setAttribute('aria-label', 'HEX SPACE — Build your ideas')
  const [mark, word, tag] = [...svg.children].filter((n) => n.tagName.toLowerCase() === 'g')
  const [cubes, hex] = [...mark.children]
  const hexLetters = [...word.children].filter((n) => n.tagName.toLowerCase() !== 'g')
  const spaceLetters = [...(word.querySelector('g')?.children || [])]
  const tagLetters = [...tag.children]

  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

  await waitForBoot()
  if (!host.value) return

  gsap.set(hex.children, { scale: 0.5, rotation: -50, opacity: 0, transformOrigin: '50% 50%' })
  gsap.set(cubes.children, { y: -60, opacity: 0 })
  gsap.set(hexLetters, { y: 80, opacity: 0 })
  gsap.set(spaceLetters, { y: 80, opacity: 0 })
  gsap.set(tagLetters, { opacity: 0, y: 14 })

  tl = gsap.timeline({ delay: introDelay(props.delay) })
  tl.to(hex.children, { scale: 1, rotation: 0, opacity: 1, duration: 1.4, ease: 'expo.out', stagger: 0.08 })
    .to(cubes.children, { y: 0, opacity: 1, duration: 0.9, ease: 'back.out(1.7)', stagger: { each: 0.07, from: 'random' } }, 0.35)
    .to(hexLetters, { y: 0, opacity: 1, duration: 0.9, ease: 'expo.out', stagger: 0.08 }, 0.55)
    .to(spaceLetters, { y: 0, opacity: 1, duration: 0.9, ease: 'expo.out', stagger: 0.06 }, 0.7)
    .to(tagLetters, { opacity: 1, y: 0, duration: 0.5, ease: 'power2.out', stagger: 0.012 }, 1.05)
})

onBeforeUnmount(() => tl?.kill())
</script>

<template>
  <span ref="host" class="hero-logo" v-html="markup" />
</template>
