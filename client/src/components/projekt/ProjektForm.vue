<template>
  <!-- Dijalog za dodavanje i uređivanje EU projekta -->
  <q-dialog v-model="prikazi" :maximized="$q.screen.lt.sm">
    <q-card class="dijalog dijalog-sirok">
      <q-form @submit="spremi">
        <q-card-section>
          <div class="text-h6">
            {{ forma.id ? $t('projekti.urediProjekt') : $t('projekti.noviProjekt') }}
          </div>
        </q-card-section>

        <q-card-section class="row q-col-gutter-sm">
          <div class="col-12 col-sm-4">
            <q-input
              v-model="forma.sifra"
              :label="$t('projekti.sifra')"
              :hint="$t('projekti.sifraUputa')"
              outlined
              dense
              maxlength="50"
            />
          </div>

          <div class="col-12 col-sm-8">
            <q-input
              v-model="forma.naziv"
              :label="$t('projekti.naziv')"
              outlined
              dense
              autofocus
              maxlength="255"
              :rules="[(v) => !!v?.trim() || $t('greske.obavezno')]"
            />
          </div>

          <div class="col-12 col-sm-8">
            <q-select
              v-model="forma.idTip"
              :options="tipovi"
              option-value="id"
              option-label="naziv"
              emit-value
              map-options
              :label="$t('projekti.tip')"
              outlined
              dense
              :rules="[(v) => !!v || $t('greske.obavezno')]"
            />
          </div>

          <div class="col-12 col-sm-4">
            <q-input
              v-model.number="forma.stopaSufinanciranja"
              :label="$t('projekti.sufinanciranje')"
              suffix="%"
              type="number"
              min="0"
              max="100"
              outlined
              dense
              :rules="[
                (v) =>
                  (Number.isInteger(v) && v >= 0 && v <= 100) || $t('greske.neispravanPostotak'),
              ]"
            />
          </div>

          <!-- Datum početka (q-date + q-popup-proxy) -->
          <div class="col-12 col-sm-6">
            <q-input
              v-model="forma.datumPocetka"
              :label="$t('projekti.datumPocetka')"
              mask="####-##-##"
              outlined
              dense
              :rules="[
                (v) => !!v || $t('greske.obavezno'),
                (v) => /^\d{4}-\d{2}-\d{2}$/.test(v) || $t('greske.neispravanDatum'),
              ]"
            >
              <template #append>
                <q-icon name="event" class="cursor-pointer">
                  <q-popup-proxy cover transition-show="scale" transition-hide="scale">
                    <q-date v-model="forma.datumPocetka" mask="YYYY-MM-DD">
                      <div class="row items-center justify-end">
                        <q-btn v-close-popup :label="$t('katalog.zatvori')" color="primary" flat />
                      </div>
                    </q-date>
                  </q-popup-proxy>
                </q-icon>
              </template>
            </q-input>
          </div>

          <!-- Rok završetka -->
          <div class="col-12 col-sm-6">
            <q-input
              v-model="forma.rokZavrsetka"
              :label="$t('projekti.rokZavrsetka')"
              mask="####-##-##"
              outlined
              dense
              :rules="[
                (v) => !!v || $t('greske.obavezno'),
                (v) => /^\d{4}-\d{2}-\d{2}$/.test(v) || $t('greske.neispravanDatum'),
                (v) =>
                  !forma.datumPocetka || v >= forma.datumPocetka || $t('greske.rokPrijePocetka'),
              ]"
            >
              <template #append>
                <q-icon name="event" class="cursor-pointer">
                  <q-popup-proxy cover transition-show="scale" transition-hide="scale">
                    <q-date v-model="forma.rokZavrsetka" mask="YYYY-MM-DD">
                      <div class="row items-center justify-end">
                        <q-btn v-close-popup :label="$t('katalog.zatvori')" color="primary" flat />
                      </div>
                    </q-date>
                  </q-popup-proxy>
                </q-icon>
              </template>
            </q-input>
          </div>

          <!-- Status (ENUM) - q-field + q-option-group -->
          <div class="col-12">
            <q-field
              :model-value="forma.status"
              :label="$t('projekti.status')"
              stack-label
              outlined
              dense
            >
              <template #control>
                <q-option-group
                  v-model="forma.status"
                  :options="opcijeStatusa"
                  type="radio"
                  inline
                  dense
                />
              </template>
            </q-field>
          </div>

          <!-- Tematske oznake (M:N) -->
          <div class="col-12">
            <q-select
              v-model="forma.oznake"
              :options="filtriraneOznake"
              option-value="id"
              option-label="naziv"
              multiple
              use-chips
              use-input
              input-debounce="0"
              :label="$t('projekti.oznake')"
              :hint="$t('projekti.oznakeUputa')"
              outlined
              dense
              @filter="filtrirajOznake"
              @new-value="novaOznaka"
            >
              <template #after>
                <q-btn flat round dense icon="more_horiz" @click="prikaziOznake = true">
                  <q-tooltip>{{ $t('katalozi.oznake') }}</q-tooltip>
                </q-btn>
              </template>
            </q-select>
          </div>

          <!-- Partneri na projektu (M:N) -->
          <div class="col-12">
            <q-select
              v-model="forma.partneri"
              :options="filtriraniPartneri"
              option-value="id"
              option-label="naziv"
              multiple
              use-chips
              use-input
              input-debounce="0"
              :label="$t('projekti.partneri')"
              outlined
              dense
              @filter="filtrirajPartnere"
            >
              <template #after>
                <q-btn flat round dense icon="more_horiz" @click="prikaziPartnere = true">
                  <q-tooltip>{{ $t('katalozi.partneri') }}</q-tooltip>
                </q-btn>
              </template>
            </q-select>
          </div>

          <!-- Opis projekta -->
          <div class="col-12">
            <q-input
              v-model="forma.opis"
              :label="$t('projekti.opis')"
              type="textarea"
              outlined
              autogrow
              :input-style="{ minHeight: '4em' }"
            />
          </div>

          <!-- Logo projekta (opcionalno) -->
          <div class="col-12">
            <div class="row items-center q-col-gutter-sm">
              <div v-if="prikazLoga" class="col-auto">
                <q-avatar rounded size="54px" class="logo-preview">
                  <img :src="prikazLoga" :alt="$t('projekti.logo')" />
                </q-avatar>
              </div>
              <div class="col">
                <q-file
                  v-model="logoDatoteka"
                  :label="$t('projekti.logo')"
                  :hint="$t('projekti.logoUputa')"
                  accept="image/png,image/jpeg,image/webp,image/gif"
                  outlined
                  dense
                  clearable
                  @update:model-value="ucitajLogoDatoteku"
                >
                  <template #prepend>
                    <q-icon name="image" />
                  </template>
                </q-file>
              </div>
              <div v-if="prikazLoga" class="col-auto">
                <q-btn flat round dense icon="delete_outline" color="negative" @click="ukloniLogo">
                  <q-tooltip>{{ $t('projekti.ukloniLogo') }}</q-tooltip>
                </q-btn>
              </div>
            </div>
          </div>
        </q-card-section>

        <q-card-actions align="right" class="q-px-md q-pb-md">
          <q-btn v-close-popup flat :label="$t('katalog.odustani')" />
          <q-btn type="submit" color="primary" :label="$t('katalog.spremi')" :loading="spremanje" />
        </q-card-actions>
      </q-form>
    </q-card>
  </q-dialog>

  <!-- Dijalog za odabir oznaka iz kataloga -->
  <q-dialog v-model="prikaziOznake">
    <q-card class="dijalog dijalog-sirok">
      <q-card-section>
        <OznakaBrowse select-request :odabrane="forma.oznake" @odabrano="preuzmiOznake" />
      </q-card-section>
      <q-card-actions align="right">
        <q-btn v-close-popup flat :label="$t('katalog.zatvori')" />
      </q-card-actions>
    </q-card>
  </q-dialog>

  <!-- Dijalog za odabir partnera iz kataloga -->
  <q-dialog v-model="prikaziPartnere">
    <q-card class="dijalog dijalog-tablica">
      <q-card-section>
        <PartnerBrowse select-request :odabrani="forma.partneri" @odabrano="preuzmiPartnere" />
      </q-card-section>
      <q-card-actions align="right">
        <q-btn v-close-popup flat :label="$t('katalog.zatvori')" />
      </q-card-actions>
    </q-card>
  </q-dialog>
</template>

<script setup>
import { ref, reactive, computed, watch } from 'vue'
import { useQuasar } from 'quasar'
import { useI18n } from 'vue-i18n'
import { api, adresaServera, porukaGreske } from '@/boot/axios'
import OznakaBrowse from '@/components/oznaka/OznakaBrowse.vue'
import PartnerBrowse from '@/components/partner/PartnerBrowse.vue'

const $q = useQuasar()
const { t } = useI18n()

const prikazi = defineModel({ type: Boolean, default: false })
const props = defineProps({
  zapis: { type: Object, default: null },
})
const emit = defineEmits(['spremljeno'])

const forma = reactive({
  id: null,
  sifra: '',
  naziv: '',
  idTip: null,
  datumPocetka: '',
  rokZavrsetka: '',
  stopaSufinanciranja: 85,
  status: 'prijavljen',
  oznake: [],
  partneri: [],
  opis: '',
})

const spremanje = ref(false)
const tipovi = ref([])
const oznake = ref([])
const filtriraneOznake = ref([])
const partneri = ref([])
const filtriraniPartneri = ref([])

const prikaziOznake = ref(false)
const prikaziPartnere = ref(false)

// ----- Logo projekta (sprema se kao MEDIUMBLOB u MySQL) -----
const logoDatoteka = ref(null)
const postojeciLogoUrl = ref('')
const noviLogoBase64 = ref(null)
const ukloniPostojeciLogo = ref(false)

const prikazLoga = computed(() => {
  if (noviLogoBase64.value) return noviLogoBase64.value
  if (postojeciLogoUrl.value && !ukloniPostojeciLogo.value) {
    return postojeciLogoUrl.value
  }
  return ''
})

function ucitajLogoDatoteku(file) {
  if (!file) {
    noviLogoBase64.value = null
    return
  }
  if (file.size > 5 * 1024 * 1024) {
    $q.notify({ type: 'warning', message: t('projekti.logoPrevelik') })
    logoDatoteka.value = null
    noviLogoBase64.value = null
    return
  }
  const citac = new FileReader()
  citac.onload = () => {
    noviLogoBase64.value = citac.result
    ukloniPostojeciLogo.value = false
  }
  citac.readAsDataURL(file)
}

function ukloniLogo() {
  logoDatoteka.value = null
  noviLogoBase64.value = null
  if (postojeciLogoUrl.value) {
    ukloniPostojeciLogo.value = true
  }
}

const opcijeStatusa = computed(() =>
  ['prijavljen', 'u_provedbi', 'zavrsen'].map((s) => ({
    value: s,
    label: t('projekti.statusi.' + s),
  })),
)

async function readPopisi() {
  try {
    const [odgTipovi, odgOznake, odgPartneri] = await Promise.all([
      api.get('/tip-projekta'),
      api.get('/oznaka'),
      api.get('/partner'),
    ])
    tipovi.value = odgTipovi.data
    oznake.value = odgOznake.data
    filtriraneOznake.value = odgOznake.data
    partneri.value = odgPartneri.data
    filtriraniPartneri.value = odgPartneri.data
  } catch (err) {
    $q.notify({ type: 'negative', message: porukaGreske(err, t) })
  }
}

watch(prikazi, (otvoren) => {
  if (otvoren) {
    const danas = new Date().toISOString().slice(0, 10)
    forma.id = props.zapis?.id ?? null
    forma.sifra = props.zapis?.sifra ?? ''
    forma.naziv = props.zapis?.naziv ?? ''
    forma.idTip = props.zapis?.idTip ?? null
    forma.datumPocetka = props.zapis?.datumPocetka
      ? String(props.zapis.datumPocetka).slice(0, 10)
      : danas
    forma.rokZavrsetka = props.zapis?.rokZavrsetka
      ? String(props.zapis.rokZavrsetka).slice(0, 10)
      : ''
    forma.stopaSufinanciranja = props.zapis?.stopaSufinanciranja ?? 85
    forma.status = props.zapis?.status ?? 'prijavljen'
    forma.oznake = [...(props.zapis?.oznake ?? [])]
    forma.partneri = [...(props.zapis?.partneri ?? [])]
    forma.opis = props.zapis?.opis ?? ''
    logoDatoteka.value = null
    postojeciLogoUrl.value = props.zapis?.imaLogo
      ? `${adresaServera()}/api/projekt/${props.zapis.id}/logo?v=${encodeURIComponent(props.zapis.datumZadnjePromjene || '')}`
      : ''
    noviLogoBase64.value = null
    ukloniPostojeciLogo.value = false
    readPopisi()
  }
})

function filtrirajOznake(tekst, update) {
  update(() => {
    const trazi = tekst.toLowerCase()
    filtriraneOznake.value = oznake.value.filter((o) => o.naziv.toLowerCase().includes(trazi))
  })
}

async function novaOznaka(naziv, done) {
  const cisto = naziv.trim()
  if (!cisto) return done()
  try {
    const odgovor = await api.post('/oznaka', { naziv: cisto })
    oznake.value.push(odgovor.data)
    done(odgovor.data, 'add-unique')
  } catch (err) {
    $q.notify({ type: 'negative', message: porukaGreske(err, t) })
    done()
  }
}

function preuzmiOznake(odabrane) {
  forma.oznake = odabrane
  prikaziOznake.value = false
  readPopisi()
}

function filtrirajPartnere(tekst, update) {
  update(() => {
    const trazi = tekst.toLowerCase()
    filtriraniPartneri.value = partneri.value.filter((p) => p.naziv.toLowerCase().includes(trazi))
  })
}

function preuzmiPartnere(odabraniPartneri) {
  forma.partneri = odabraniPartneri
  prikaziPartnere.value = false
  readPopisi()
}

function podaci() {
  return {
    sifra: forma.sifra,
    naziv: forma.naziv,
    idTip: forma.idTip,
    datumPocetka: forma.datumPocetka,
    rokZavrsetka: forma.rokZavrsetka,
    stopaSufinanciranja: forma.stopaSufinanciranja,
    status: forma.status,
    opis: forma.opis,
    oznake: forma.oznake.map((o) => o.id),
    partneri: forma.partneri.map((p) => p.id),
  }
}

async function spremi() {
  spremanje.value = true
  try {
    let idProjekta = forma.id
    if (idProjekta) {
      await api.put(`/projekt/${idProjekta}`, podaci())
    } else {
      const odgovor = await api.post('/projekt', podaci())
      idProjekta = odgovor.data.id
    }

    if (noviLogoBase64.value) {
      await api.post(`/projekt/${idProjekta}/logo`, { slika: noviLogoBase64.value })
    } else if (ukloniPostojeciLogo.value && forma.id) {
      await api.delete(`/projekt/${idProjekta}/logo`)
    }

    prikazi.value = false
    $q.notify({ type: 'positive', message: t('katalog.spremljeno') })
    emit('spremljeno')
  } catch (err) {
    $q.notify({ type: 'negative', message: porukaGreske(err, t) })
  } finally {
    spremanje.value = false
  }
}
</script>

<style scoped>
.logo-preview {
  border: 1px solid rgba(0, 0, 0, 0.14);
  background: #fff;
}

.logo-preview img {
  object-fit: contain;
}
</style>
