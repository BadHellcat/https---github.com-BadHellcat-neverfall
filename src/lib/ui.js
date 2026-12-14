import { reactive } from 'vue'

const motion = !window.matchMedia('(prefers-reduced-motion: reduce)').matches

export const ui = reactive({
  product: null,
  legal: '',
  preset: '',
  homeSolid: false,
  curtain: false,
  revealAt: 0,
  /* Start screen is covering the page. Page intros wait for this to clear. */
  boot: motion,
  /* performance.now() timestamp when page animations may begin. */
  playAt: 0,
})

export const home = { go: null }
