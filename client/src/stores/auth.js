// Stanje prijave - pohranjeno u localStorage kako bi korisnik ostao prijavljen
import { reactive, computed } from 'vue'

const KLJUC = 'eu_projekti_prijava'

function ucitaj() {
  try {
    return JSON.parse(localStorage.getItem(KLJUC)) || {}
  } catch {
    return {}
  }
}

const spremljeno = ucitaj()

export const auth = reactive({
  token: spremljeno.token || null,
  user: spremljeno.user || null, // { id, username, uloga }
})

export const prijavljen = computed(() => !!auth.token)
export const jeAdmin = computed(() => auth.user?.uloga === 'admin')

export function spremiPrijavu(token, user) {
  auth.token = token
  auth.user = user
  localStorage.setItem(KLJUC, JSON.stringify({ token, user }))
}

export function odjava() {
  auth.token = null
  auth.user = null
  localStorage.removeItem(KLJUC)
}
