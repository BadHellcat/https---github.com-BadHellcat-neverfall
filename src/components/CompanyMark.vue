<script setup>
import { ref } from 'vue'
import gsap from 'gsap'
import logoRaw from '../../public/media/logo-light.svg?raw'

const props = defineProps({
  /* On a blue field the brand blue disappears, so those faces turn black. */
  ink: { type: Boolean, default: false },
})

const host = ref(null)
let tl

const markup = (() => {
  const doc = new DOMParser().parseFromString(logoRaw, 'image/svg+xml')
  const svg = doc.querySelector('svg')
  const mark = [...svg.children].find((node) => node.tagName.toLowerCase() === 'g')
  const fills = { st0: '#ffffff', st1: props.ink ? '#121212' : '#4157a3', st2: '#121626' }
  mark.querySelectorAll('[class]').forEach((el) => {
    const fill = fills[el.getAttribute('class')]
    if (fill) el.setAttribute('fill', fill)
    el.removeAttribute('class')
  })
  svg.setAttribute('viewBox', '145 90 450 520')
  svg.setAttribute('role', 'img')
  svg.removeAttribute('id')
  svg.removeAttribute('data-name')
  svg.innerHTML = ''
  svg.append(mark)
  return svg.outerHTML.replace(/<\?xml[^>]*>/, '')
})()

function play() {
  const svg = host.value?.querySelector('svg')
  if (!svg || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
  const [cubes, hex] = [...svg.querySelector('g').children]
  const faces = [...cubes.querySelectorAll('path, polygon')]
  const rings = [...hex.querySelectorAll('path')]
  tl?.kill()
  gsap.set([...faces, ...rings], { transformOrigin: '50% 50%', transformBox: 'fill-box' })
  tl = gsap.timeline()
  tl.from(rings, {
    scale: 0.62,
    rotation: -24,
    opacity: 0,
    duration: 0.85,
    ease: 'expo.out',
    stagger: 0.08,
  }).from(
    faces,
    {
      scale: 0.15,
      opacity: 0,
      duration: 0.55,
      ease: 'back.out(2.1)',
      stagger: { each: 0.045, from: 'center' },
    },
    0.28,
  )
}

defineExpose({ play })
</script>

<template>
  <span ref="host" class="company-mark" v-html="markup" />
</template>
