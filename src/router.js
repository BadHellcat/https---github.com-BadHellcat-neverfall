import { createRouter, createWebHistory } from 'vue-router'

const routes = [
  {
    path: '/',
    name: 'home',
    component: () => import('./pages/HomePage.vue'),
    meta: { label: 'Home', title: 'HEX SPACE — modular storage systems and camping solutions' },
  },
  {
    path: '/catalog',
    name: 'catalog',
    component: () => import('./pages/CatalogPage.vue'),
    meta: { label: 'Catalog', title: 'Catalog — HEX SPACE' },
  },
  {
    path: '/about',
    name: 'about',
    component: () => import('./pages/AboutPage.vue'),
    meta: { label: 'About us', title: 'About us — HEX SPACE' },
  },
  {
    path: '/contacts',
    name: 'contacts',
    component: () => import('./pages/ContactsPage.vue'),
    meta: { label: 'Contacts', title: 'Contacts — HEX SPACE' },
  },
  { path: '/:pathMatch(.*)*', redirect: '/' },
]

export default createRouter({
  history: createWebHistory(),
  routes,
  scrollBehavior: () => false,
})
