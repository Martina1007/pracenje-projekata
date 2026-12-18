// Axios konfiguracija za komunikaciju s Express API serverom
import { defineBoot } from '#q-app'
import axios from 'axios'
import { auth, odjava } from '@/stores/auth'
import { postavke, zadanaAdresaServera } from '@/stores/postavke'

export function adresaServera() {
  const adresa = postavke.adresaServera.trim().replace(/\/+$/, '')
  return adresa || zadanaAdresaServera
}

const api = axios.create()

// Interceptor zahtjeva: dodaje baseURL i JWT token (ako je korisnik prijavljen)
api.interceptors.request.use((config) => {
  config.baseURL = adresaServera() + '/api'
  if (auth.token) {
    config.headers.Authorization = `Bearer ${auth.token}`
  }
  return config
})

// Pretvaranje greške zahtjeva u prevedenu poruku za korisnika
export function porukaGreske(err, t) {
  if (!err.response) {
    return t('greske.mreza')
  }
  if (err.response.data?.greska) {
    return t(err.response.data.greska)
  }
  return `${t('greske.server')} (${err.response.status})`
}

export default defineBoot(({ app, router }) => {
  app.config.globalProperties.$api = api

  // Ako token istekne (401), automatski odjavljujemo korisnika i šaljemo na prijavu
  api.interceptors.response.use(
    (odgovor) => odgovor,
    (greska) => {
      if (greska.response?.status === 401 && auth.token) {
        odjava()
        router.push('/prijava')
      }
      return Promise.reject(greska)
    },
  )
})

export { api }
