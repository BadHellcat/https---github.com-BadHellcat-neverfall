import { nextTick, onBeforeUnmount, onMounted, watch } from 'vue'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

import { reduced } from './scroll.js'
import { ui } from './ui.js'

/* Resolves once the start screen begins to lift. */
export function waitForBoot() {
  if (!ui.boot) return Promise.resolve()
  return new Promise((resolve) => {
    const stop = watch(
      () => ui.boot,
      (v) => {
        if (!v) {
          stop()
          resolve()
        }
      },
    )
    setTimeout(() => {
      stop()
      resolve()
    }, 8000)
  })
}

/* Seconds to wait so an intro begins as the start screen (or route curtain) finishes. */
export function introDelay(min = 0.12) {
  const remain = ui.playAt ? (ui.playAt - performance.now()) / 1000 : -1
  if (remain > 0) return Math.max(min, remain)
  const elapsed = ui.revealAt ? (performance.now() - ui.revealAt) / 1000 : 1
  return elapsed < 0.9 ? Math.max(min, 0.48 - elapsed) : min
}

/* Wait until the page curtain starts lifting, then return intro delay in seconds. */
export function waitForIntro() {
  return waitForBoot().then(
    () =>
      new Promise((resolve) => {
        if (!ui.curtain) return resolve(introDelay())
        const stop = watch(
          () => ui.curtain,
          (v) => {
            if (!v) {
              stop()
              resolve(introDelay())
            }
          },
        )
        setTimeout(() => {
          stop()
          resolve(0.1)
        }, 2400)
      }),
  )
}

export function splitWords(el) {
  if (el.dataset.splitDone) return el.querySelectorAll('.word > span')
  const list = el.textContent.trim().split(/\s+/)
  el.textContent = ''
  for (const w of list) {
    const outer = document.createElement('span')
    outer.className = 'word'
    const inner = document.createElement('span')
    inner.textContent = w
    outer.append(inner)
    el.append(outer)
  }
  el.dataset.splitDone = '1'
  return el.querySelectorAll('.word > span')
}

export function splitChars(el) {
  if (el.dataset.splitDone) return el.querySelectorAll('.char')
  const words = el.textContent.trim().split(/\s+/)
  el.textContent = ''
  el.setAttribute('aria-label', words.join(' '))
  words.forEach((w, i) => {
    const word = document.createElement('span')
    word.className = 'char-word'
    word.setAttribute('aria-hidden', 'true')
    for (const ch of w) {
      const c = document.createElement('span')
      c.className = 'char'
      c.textContent = ch
      word.append(c)
    }
    el.append(word)
    if (i < words.length - 1) el.append(' ')
  })
  el.dataset.splitDone = '1'
  return el.querySelectorAll('.char')
}

export function magnetic(el) {
  const toX = gsap.quickTo(el, 'x', { duration: 0.6, ease: 'power3.out' })
  const toY = gsap.quickTo(el, 'y', { duration: 0.6, ease: 'power3.out' })
  const move = (e) => {
    const r = el.getBoundingClientRect()
    toX((e.clientX - r.left - r.width / 2) * 0.22)
    toY((e.clientY - r.top - r.height / 2) * 0.32)
  }
  const leave = () => {
    toX(0)
    toY(0)
  }
  el.addEventListener('pointermove', move)
  el.addEventListener('pointerleave', leave)
  return () => {
    el.removeEventListener('pointermove', move)
    el.removeEventListener('pointerleave', leave)
  }
}

export function tilt(el, strength = 6) {
  const rx = gsap.quickTo(el, 'rotationX', { duration: 0.7, ease: 'power3.out' })
  const ry = gsap.quickTo(el, 'rotationY', { duration: 0.7, ease: 'power3.out' })
  gsap.set(el, { transformPerspective: 900 })
  const move = (e) => {
    const r = el.getBoundingClientRect()
    ry(((e.clientX - r.left) / r.width - 0.5) * strength * 2)
    rx(-((e.clientY - r.top) / r.height - 0.5) * strength * 2)
  }
  const leave = () => {
    rx(0)
    ry(0)
  }
  el.addEventListener('pointermove', move)
  el.addEventListener('pointerleave', leave)
  return () => {
    el.removeEventListener('pointermove', move)
    el.removeEventListener('pointerleave', leave)
  }
}

/*
 * Shared page motion: [data-split] word masks, [data-reveal] batches, image
 * clip reveals and magnetic buttons, scoped to the page root. `build` adds
 * page-specific timelines; `delay` accounts for the page curtain.
 */
export function usePageMotion(root, build) {
  let ctx
  const cleanups = []

  onMounted(async () => {
    await nextTick()
    const el = root.value
    if (!el) return
    const hero = el.querySelector('.page-hero')
    if (!reduced && hero) gsap.set(hero, { autoAlpha: 0 })
    const delay = reduced ? 0 : await waitForIntro()

    ctx = gsap.context(() => {
      if (reduced) {
        build?.({ el, delay: 0, reduced: true, cleanups })
        return
      }

      el.querySelectorAll('[data-split]').forEach((title) => {
        const words = splitWords(title)
        const top = title.getBoundingClientRect().top < window.innerHeight
        gsap.from(words, {
          yPercent: 118,
          rotate: 4,
          duration: 1.1,
          ease: 'expo.out',
          stagger: 0.05,
          delay: top ? delay : 0,
          scrollTrigger: top ? undefined : { trigger: title, start: 'top 88%', once: true },
        })
      })

      let firstBatch = true
      ScrollTrigger.batch(el.querySelectorAll('[data-reveal]'), {
        start: 'top 90%',
        once: true,
        onEnter: (els) => {
          gsap.to(els, { opacity: 1, y: 0, duration: 1, ease: 'expo.out', stagger: 0.07, delay: firstBatch ? Math.max(0, delay - 0.15) : 0, overwrite: true })
          firstBatch = false
        },
      })

      ScrollTrigger.batch(el.querySelectorAll('.product-media img, .step-img, [data-clip]'), {
        start: 'top 92%',
        once: true,
        onEnter: (els) =>
          gsap.fromTo(
            els,
            { clipPath: 'inset(100% 0% 0% 0%)', scale: 1.18 },
            { clipPath: 'inset(0% 0% 0% 0%)', scale: 1, duration: 1.3, ease: 'expo.out', stagger: 0.08 },
          ),
      })

      if (window.matchMedia('(pointer: fine)').matches) {
        el.querySelectorAll('.btn-primary, .chip-solid, [data-magnetic]').forEach((b) => cleanups.push(magnetic(b)))
        el.querySelectorAll('[data-tilt]').forEach((b) => cleanups.push(tilt(b, Number(b.dataset.tilt) || 5)))
      }

      build?.({ el, delay, reduced: false, cleanups })
      if (hero) gsap.to(hero, { autoAlpha: 1, duration: 0.45, delay, ease: 'power2.out' })
    }, el)

    requestAnimationFrame(() => ScrollTrigger.refresh())
  })

  onBeforeUnmount(() => {
    cleanups.splice(0).forEach((fn) => fn())
    ctx?.revert()
  })
}
