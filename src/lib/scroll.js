import Lenis from 'lenis'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

gsap.registerPlugin(ScrollTrigger)

export const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches

let lenis = null
const listeners = new Set()

const emit = (y) => {
  for (const fn of listeners) fn(y)
}

export function initScroll() {
  if ('scrollRestoration' in history) history.scrollRestoration = 'manual'
  if (reduced) {
    window.addEventListener('scroll', () => emit(window.scrollY), { passive: true })
    return
  }
  lenis = new Lenis({ duration: 1.25, easing: (t) => 1 - Math.pow(1 - t, 4), smoothWheel: true })
  lenis.on('scroll', ({ scroll }) => {
    ScrollTrigger.update()
    emit(scroll)
  })
  gsap.ticker.add((time) => lenis.raf(time * 1000))
  gsap.ticker.lagSmoothing(0)
}

export function onScroll(fn) {
  listeners.add(fn)
  return () => listeners.delete(fn)
}

export function scrollTo(target, { offset = 0, duration = 1.6 } = {}) {
  if (lenis) return lenis.scrollTo(target, { offset, duration })
  if (typeof target === 'number') window.scrollTo({ top: target })
  else target?.scrollIntoView({ behavior: 'auto' })
}

export function jump(y = 0) {
  if (lenis) lenis.scrollTo(y, { immediate: true, force: true })
  else window.scrollTo(0, y)
  emit(y)
}

export const stopScroll = () => lenis?.stop()
export const startScroll = () => lenis?.start()
