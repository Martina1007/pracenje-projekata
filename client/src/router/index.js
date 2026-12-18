import { defineRouter } from '#q-app'
import {
  createMemoryHistory,
  createRouter,
  createWebHashHistory,
  createWebHistory,
} from 'vue-router'

import routes from './routes.js'
import { auth } from '@/stores/auth'

export default defineRouter(() => {
  const createHistory = import.meta.env.QUASAR_SERVER
    ? createMemoryHistory
    : import.meta.env.QUASAR_VUE_ROUTER_MODE === 'history'
      ? createWebHistory
      : createWebHashHistory

  const Router = createRouter({
    scrollBehavior: () => ({ left: 0, top: 0 }),
    routes,
    history: createHistory(import.meta.env.QUASAR_VUE_ROUTER_BASE),
  })

  // Zaštita ruta prema prijavi i ulozi korisnika
  Router.beforeEach((to) => {
    if (to.meta.trebaPrijava && !auth.token) {
      return { path: '/prijava', query: { povratak: to.fullPath } }
    }
    if (to.meta.samoAdmin && auth.user?.uloga !== 'admin') {
      return '/'
    }
  })

  return Router
})
