<template>
  <!-- Izvještaj cijelog EU projekta za pregled i ispis / PDF -->
  <div v-if="projekt">
    <div class="row items-center q-mb-md print-hide">
      <q-btn flat icon="arrow_back" :label="$t('ispis.natrag')" @click="router.back()" />
      <q-space />
      <q-btn color="primary" icon="print" :label="$t('ispis.ispisi')" @click="ispisi" />
    </div>

    <!-- Zaglavlje izvještaja -->
    <div class="row items-start justify-between q-mb-sm no-wrap q-gutter-x-md">
      <div class="row items-center no-wrap q-gutter-x-md col">
        <q-avatar v-if="projekt.imaLogo" rounded size="64px" class="logo-ispis">
          <img
            :src="`${adresaServera()}/api/projekt/${projekt.id}/logo?v=${encodeURIComponent(projekt.datumZadnjePromjene || '')}`"
            :alt="projekt.naziv"
          />
        </q-avatar>
        <div>
          <div class="text-overline text-primary">{{ projekt.tip }}</div>
          <h4 class="q-my-xs">{{ projekt.naziv }}</h4>
          <div v-if="projekt.sifra" class="text-subtitle2 text-grey-7">
            {{ $t('projekti.sifra') }}: {{ projekt.sifra }}
          </div>
        </div>
      </div>
      <q-badge
        :color="bojaStatusaProjekta[projekt.status]"
        :label="$t('projekti.statusi.' + projekt.status)"
        class="q-pa-sm"
      />
    </div>

    <div v-if="projekt.oznake?.length" class="q-my-sm">
      <q-chip v-for="o in projekt.oznake" :key="o.id" :label="o.naziv" dense size="sm" />
    </div>

    <p class="q-mt-sm">
      <strong>{{ $t('projekti.razdoblje') }}:</strong>
      {{ formatDatum(projekt.datumPocetka) }} – {{ formatDatum(projekt.rokZavrsetka) }} ·
      <strong>{{ $t('projekti.sufinanciranje') }}:</strong> {{ projekt.stopaSufinanciranja }}% ·
      <strong>{{ $t('projekti.budzet') }}:</strong> {{ formatEuro(projekt.ukupniBudzet) }} ·
      <strong>{{ $t('aktivnosti.utroseno') }}:</strong> {{ formatEuro(projekt.ukupnoUtroseno) }}
    </p>

    <p v-if="projekt.opis">{{ projekt.opis }}</p>

    <div v-if="projekt.partneri?.length" class="q-mb-md">
      <strong>{{ $t('projekti.partneri') }}:</strong>
      {{ projekt.partneri.map((p) => (p.grad ? `${p.naziv} (${p.grad})` : p.naziv)).join(', ') }}
    </div>

    <q-separator class="q-my-md" />

    <!-- Aktivnosti i zadaci -->
    <h5 class="q-mt-sm q-mb-md">{{ $t('ispis.aktivnostiIZadaci') }}</h5>

    <p v-if="!projekt.aktivnosti?.length" class="text-grey-7">{{ $t('katalog.nemaPodataka') }}</p>

    <div v-for="a in projekt.aktivnosti" :key="a.id" class="ispis-blok q-mb-lg">
      <div class="row items-center justify-between q-mb-xs">
        <div class="text-h6">{{ a.rbr }}. {{ a.naziv }}</div>
        <div class="text-subtitle2">
          {{ $t('aktivnosti.budzet') }}: <strong>{{ formatEuro(a.budzet) }}</strong> ·
          {{ $t('aktivnosti.utroseno') }}: <strong>{{ formatEuro(a.utroseno) }}</strong>
        </div>
      </div>

      <ul v-if="a.zadaci?.length" class="q-my-xs">
        <li v-for="z in a.zadaci" :key="z.id" class="q-mb-xs">
          <span>{{ z.dovrsen ? '☑' : '☐' }}</span>
          <strong class="q-ml-xs">{{ z.naziv }}</strong>
          <span class="text-grey-7">
            ({{ $t('zadaci.rok') }}: {{ formatDatum(z.rokIzvrsenja) }} ·
            {{ $t('zadaci.prioriteti.' + z.prioritet) }})
          </span>
          <div v-if="z.opisZadatka" class="text-caption q-ml-md">{{ z.opisZadatka }}</div>
        </li>
      </ul>
      <div v-else class="text-caption text-grey-7 q-ml-sm">{{ $t('projekti.nemaZadataka') }}</div>
    </div>
  </div>

  <q-inner-loading :showing="ucitavanje" />
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { useQuasar } from 'quasar'
import { useI18n } from 'vue-i18n'
import { api, adresaServera, porukaGreske } from '@/boot/axios'
import { formatEuro, formatDatum, bojaStatusaProjekta } from '@/utils/format'

const props = defineProps({
  idProjekta: { type: [String, Number], required: true },
})

const router = useRouter()
const $q = useQuasar()
const { t } = useI18n()

const projekt = ref(null)
const ucitavanje = ref(false)

async function read() {
  ucitavanje.value = true
  try {
    const odgovor = await api.get(`/projekt/${props.idProjekta}/ispis`)
    projekt.value = odgovor.data
  } catch (err) {
    $q.notify({ type: 'negative', message: porukaGreske(err, t) })
  } finally {
    ucitavanje.value = false
  }
}

onMounted(read)

function ispisi() {
  window.print()
}
</script>

<style scoped>
.logo-ispis {
  border: 1px solid rgba(0, 0, 0, 0.12);
  background: #fff;
  flex-shrink: 0;
}

.logo-ispis img {
  object-fit: contain;
}
</style>
