<template>
  <!-- Sažetak budžeta i napretka aktivnosti projekta -->
  <div class="row q-col-gutter-sm q-mb-md">
    <div class="col-12 col-sm-4">
      <div class="kpi-kartica">
        <div class="text-caption text-grey-7">{{ $t('aktivnosti.ukupniBudzet') }}</div>
        <div class="text-h6 text-primary">{{ formatEuro(ukupniBudzet) }}</div>
      </div>
    </div>
    <div class="col-12 col-sm-4">
      <div class="kpi-kartica" style="border-left-color: #ed8b00">
        <div class="text-caption text-grey-7">{{ $t('aktivnosti.ukupnoUtroseno') }}</div>
        <div class="text-h6">{{ formatEuro(ukupnoUtroseno) }}</div>
      </div>
    </div>
    <div class="col-12 col-sm-4">
      <div class="kpi-kartica" style="border-left-color: #1f8b4c">
        <div class="text-caption text-grey-7">{{ $t('aktivnosti.dovrseniZadaci') }}</div>
        <div class="text-h6 text-positive">{{ ukupnoDovrsenih }} / {{ ukupnoZadataka }}</div>
      </div>
    </div>
  </div>

  <!-- Računalo: tablica aktivnosti -->
  <q-table
    v-if="!naMobitelu"
    :title="$t('aktivnosti.naslov', { projekt: nazivProjekta })"
    :rows="redovi"
    :columns="stupci"
    row-key="id"
    :loading="ucitavanje"
    :no-data-label="$t('katalog.nemaPodataka')"
    :pagination="{ rowsPerPage: 0 }"
    flat
  >
    <template #top-right>
      <q-btn
        color="primary"
        icon="add"
        :label="$t('aktivnosti.dodaj')"
        no-caps
        @click="otvoriDodavanje"
      />
      <q-btn flat round icon="refresh" class="q-ml-sm" :loading="ucitavanje" @click="read">
        <q-tooltip>{{ $t('katalog.osvjezi') }}</q-tooltip>
      </q-btn>
    </template>

    <!-- Iskorištenost budžeta -->
    <template #body-cell-iskoristenost="props">
      <q-td :props="props" style="min-width: 130px">
        <template v-if="props.row.budzet > 0">
          <div class="text-caption q-mb-xs">
            {{ Math.round((props.row.utroseno / props.row.budzet) * 100) }}%
          </div>
          <q-linear-progress
            :value="Math.min(1, props.row.utroseno / props.row.budzet)"
            :color="props.row.utroseno > props.row.budzet ? 'negative' : 'primary'"
            rounded
            size="6px"
          />
        </template>
        <span v-else class="text-grey-6">–</span>
      </q-td>
    </template>

    <!-- Zadaci aktivnosti (gumb koji otvara dijalog sa zadacima) -->
    <template #body-cell-zadaci="props">
      <q-td :props="props">
        <q-btn
          outline
          dense
          no-caps
          size="sm"
          icon="checklist"
          :color="
            props.row.brojZadataka > 0 && props.row.brojDovrsenih === props.row.brojZadataka
              ? 'positive'
              : 'primary'
          "
          :label="`${props.row.brojDovrsenih} / ${props.row.brojZadataka}`"
          @click="otvoriZadatke(props.row)"
        >
          <q-tooltip>{{ $t('zadaci.otvoriZadatke') }}</q-tooltip>
        </q-btn>
      </q-td>
    </template>

    <template #body-cell-akcije="props">
      <q-td :props="props" class="no-wrap">
        <q-btn flat round dense icon="checklist" color="primary" @click="otvoriZadatke(props.row)">
          <q-tooltip>{{ $t('zadaci.naslovKratko') }}</q-tooltip>
        </q-btn>
        <q-btn flat round dense icon="edit" @click="otvoriUredivanje(props.row)">
          <q-tooltip>{{ $t('katalog.uredi') }}</q-tooltip>
        </q-btn>
        <q-btn flat round dense icon="delete" color="negative" @click="obrisi(props.row)">
          <q-tooltip>{{ $t('katalog.obrisi') }}</q-tooltip>
        </q-btn>
      </q-td>
    </template>
  </q-table>

  <!-- Mobitel: popis aktivnosti -->
  <template v-else>
    <div class="row items-center no-wrap q-mb-sm">
      <div class="text-h6 col">{{ $t('aktivnosti.naslov', { projekt: nazivProjekta }) }}</div>
      <q-btn round color="primary" icon="add" @click="otvoriDodavanje" />
      <q-btn flat round icon="refresh" class="q-ml-xs" :loading="ucitavanje" @click="read" />
    </div>

    <q-list v-if="redovi.length" bordered separator>
      <q-item v-for="a in redovi" :key="a.id" clickable @click="otvoriZadatke(a)">
        <q-item-section avatar>
          <q-avatar color="primary" text-color="white" size="md">{{ a.rbr }}</q-avatar>
        </q-item-section>
        <q-item-section>
          <q-item-label class="text-weight-bold">{{ a.naziv }}</q-item-label>
          <q-item-label caption>
            {{ $t('aktivnosti.budzet') }}: {{ formatEuro(a.budzet) }} ·
            {{ $t('zadaci.naslovKratko') }}: {{ a.brojDovrsenih }}/{{ a.brojZadataka }}
          </q-item-label>
        </q-item-section>
        <q-item-section side>
          <q-btn flat round dense icon="more_vert" @click.stop>
            <q-menu auto-close>
              <q-list style="min-width: 160px">
                <q-item clickable @click="otvoriZadatke(a)">
                  <q-item-section avatar><q-icon name="checklist" /></q-item-section>
                  <q-item-section>{{ $t('zadaci.naslovKratko') }}</q-item-section>
                </q-item>
                <q-item clickable @click="otvoriUredivanje(a)">
                  <q-item-section avatar><q-icon name="edit" /></q-item-section>
                  <q-item-section>{{ $t('katalog.uredi') }}</q-item-section>
                </q-item>
                <q-separator />
                <q-item clickable @click="obrisi(a)">
                  <q-item-section avatar><q-icon name="delete" color="negative" /></q-item-section>
                  <q-item-section>{{ $t('katalog.obrisi') }}</q-item-section>
                </q-item>
              </q-list>
            </q-menu>
          </q-btn>
        </q-item-section>
      </q-item>
    </q-list>
    <p v-else-if="!ucitavanje" class="text-grey-7">{{ $t('katalog.nemaPodataka') }}</p>
  </template>

  <!-- Dijalog za unos / uređivanje aktivnosti -->
  <AktivnostForm
    v-model="prikaziFormu"
    :zapis="odabrana"
    :id-projekta="idProjekta"
    :sljedeci-rbr="sljedeciRbr"
    @spremljeno="read"
  />

  <!-- Dijalog s tablicom zadataka odabrane aktivnosti (obavezan dijalog s prikazom podataka!) -->
  <q-dialog v-if="aktivnostZaZadatke" v-model="prikaziZadatke" :maximized="naMobitelu">
    <q-card class="dijalog dijalog-tablica">
      <q-card-section>
        <ZadatakBrowse
          :id-projekta="idProjekta"
          :id-aktivnosti="aktivnostZaZadatke.id"
          :naziv-aktivnosti="`${aktivnostZaZadatke.rbr}. ${aktivnostZaZadatke.naziv}`"
          @promjena="read"
        />
      </q-card-section>
      <q-card-actions align="right">
        <q-btn v-close-popup flat :label="$t('katalog.zatvori')" />
      </q-card-actions>
    </q-card>
  </q-dialog>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useQuasar } from 'quasar'
import { useI18n } from 'vue-i18n'
import { api, porukaGreske } from '@/boot/axios'
import { formatEuro } from '@/utils/format'

import AktivnostForm from './AktivnostForm.vue'
import ZadatakBrowse from '@/components/zadatak/ZadatakBrowse.vue'

const $q = useQuasar()
const { t } = useI18n()
const naMobitelu = computed(() => $q.screen.lt.md)

const props = defineProps({
  idProjekta: { type: Number, required: true },
  nazivProjekta: { type: String, default: '' },
})

const redovi = ref([])
const ucitavanje = ref(false)

const ukupniBudzet = computed(() => redovi.value.reduce((s, a) => s + Number(a.budzet || 0), 0))
const ukupnoUtroseno = computed(() => redovi.value.reduce((s, a) => s + Number(a.utroseno || 0), 0))
const ukupnoZadataka = computed(() =>
  redovi.value.reduce((s, a) => s + Number(a.brojZadataka || 0), 0),
)
const ukupnoDovrsenih = computed(() =>
  redovi.value.reduce((s, a) => s + Number(a.brojDovrsenih || 0), 0),
)
const sljedeciRbr = computed(() => Math.max(0, ...redovi.value.map((r) => r.rbr)) + 1)

const stupci = computed(() => [
  { name: 'rbr', label: t('aktivnosti.rbr'), field: 'rbr', align: 'right', sortable: true },
  { name: 'naziv', label: t('aktivnosti.naziv'), field: 'naziv', align: 'left', sortable: true },
  {
    name: 'budzet',
    label: t('aktivnosti.budzet'),
    field: 'budzet',
    align: 'right',
    sortable: true,
    format: (v) => formatEuro(v),
  },
  {
    name: 'utroseno',
    label: t('aktivnosti.utroseno'),
    field: 'utroseno',
    align: 'right',
    sortable: true,
    format: (v) => formatEuro(v),
  },
  { name: 'iskoristenost', label: t('aktivnosti.iskoristenost'), field: 'utroseno', align: 'left' },
  { name: 'zadaci', label: t('zadaci.naslovKratko'), field: 'brojZadataka', align: 'center' },
  { name: 'akcije', label: '', field: 'id', align: 'right' },
])

async function read() {
  ucitavanje.value = true
  try {
    const odgovor = await api.get(`/projekt/${props.idProjekta}/aktivnosti`)
    redovi.value = odgovor.data
  } catch (err) {
    $q.notify({ type: 'negative', message: porukaGreske(err, t) })
  } finally {
    ucitavanje.value = false
  }
}

onMounted(read)

const prikaziFormu = ref(false)
const odabrana = ref(null)

function otvoriDodavanje() {
  odabrana.value = null
  prikaziFormu.value = true
}

function otvoriUredivanje(red) {
  odabrana.value = red
  prikaziFormu.value = true
}

const prikaziZadatke = ref(false)
const aktivnostZaZadatke = ref(null)

function otvoriZadatke(red) {
  aktivnostZaZadatke.value = red
  prikaziZadatke.value = true
}

function obrisi(red) {
  $q.dialog({
    title: t('katalog.brisanje'),
    message: t('aktivnosti.potvrdaBrisanja', { naziv: red.naziv }),
    cancel: { label: t('katalog.odustani'), flat: true },
    ok: { label: t('katalog.obrisi'), color: 'negative' },
    persistent: true,
  }).onOk(async () => {
    try {
      await api.delete(`/projekt/${props.idProjekta}/aktivnosti/${red.id}`)
      $q.notify({ type: 'positive', message: t('katalog.obrisano') })
      await read()
    } catch (err) {
      $q.notify({ type: 'negative', message: porukaGreske(err, t) })
    }
  })
}
</script>
