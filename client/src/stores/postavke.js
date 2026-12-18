// Postavke aplikacije (jezik, tamni način, adresa servera) u localStorage
import { reactive, watch } from 'vue'

const KLJUC = 'eu_projekti_postavke'
const ZADANO = { jezik: 'hr', tamniNacin: false, adresaServera: '' }

export const zadanaAdresaServera = `http://${window.location.hostname}:3000`

function ucitaj() {
  try {
    return { ...ZADANO, ...JSON.parse(localStorage.getItem(KLJUC)) }
  } catch {
    return { ...ZADANO }
  }
}

export const postavke = reactive(ucitaj())

watch(postavke, () => localStorage.setItem(KLJUC, JSON.stringify(postavke)))
