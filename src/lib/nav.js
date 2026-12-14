import router from '../router.js'
import { home, ui } from './ui.js'
import { scrollTo } from './scroll.js'

const pages = { top: '/', catalog: '/catalog', about: '/about', contacts: '/contacts' }

export function go(id) {
  const route = router.currentRoute.value
  if (id === 'top' && route.name === 'home') return home.go?.('top')
  if (pages[id]) {
    if (route.path === pages[id]) return scrollTo(0)
    return router.push(pages[id])
  }
  if (route.name === 'home') return home.go?.(id)
  return router.push({ path: '/', hash: `#${id}` })
}

export function toForm() {
  const route = router.currentRoute.value
  if (route.name === 'home') return home.go?.('contacts')
  if (route.name === 'contacts') {
    const el = document.getElementById('contact-form')
    if (el) scrollTo(el, { offset: -110, duration: 1.2 })
    return
  }
  router.push('/contacts')
}

export function order(text) {
  ui.preset = text
  toForm()
}

export function openProduct(key, products) {
  ui.product = products[key] || null
}
