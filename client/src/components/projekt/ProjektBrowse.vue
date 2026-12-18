<template>
  <!-- Obavijest za neregistrirane goste -->
  <q-banner v-if="!prijavljen" rounded class="bg-blue-1 text-primary q-mb-md">
    <template #avatar>
      <q-icon name="info" color="primary" />
    </template>
    {{ $t('projekti.gostPoruka') }}
    <template #action>
      <q-btn flat color="primary" :label="$t('auth.prijava')" to="/prijava" no-caps />
    </template>
  </q-banner>

  <!-- Traka za pretraživanje i filtriranje (poziva backend API) -->
  <div class="row q-col-gutter-sm items-center q-mb-md">
    <div class="col-12 col-sm-5 col-md-4">
      <q-input
        v-model="trazi"
        :label="$t('projekti.pretrazi')"
        outlined
        dense
        clearable
        debounce="350"
        hide-bottom-space
      >
        <template #prepend>
          <q-icon name="search" />
        </template>
      </q-input>
    </div>

    <div class="col-6 col-sm-3 col-md-3">
      <q-select
        v-model="filterStatus"
        :options="opcijeStatusa"
        emit-value
        map-options
        clearable
        outlined
        dense
        hide-bottom-space
        :label="$t('projekti.status')"
      />
    </div>

    <div class="col-6 col-sm-4 col-md-3">
      <q-select
        v-model="filterTip"
        :options="tipovi"
        option-value="id"
        option-label="naziv"
        emit-value
        map-options
        clearable
        outlined
        dense
        hide-bottom-space
        :label="$t('projekti.tip')"
      />
    </div>

    <div v-if="jeAdmin" class="col-12 col-md-2">
      <q-toggle v-model="samoMoji" :label="$t('projekti.samoMoji')" dense />
    </div>
  </div>

  <!-- Računalo: tablica s paginacijom i sortiranjem na serveru -->
  <q-table
    v-if="!naMobitelu"
    v-model:pagination="paginacija"
    :rows="redovi"
    :columns="stupci"
    :visible-columns="vidljiviStupci"
    row-key="id"
    :loading="ucitavanje"
    :no-data-label="$t('projekti.nemaProjekata')"
    :rows-per-page-options="[5, 10, 20, 0]"
    flat
    @request="onRequest"
  >
    <template #top-left>
      <div class="q-table__title">
        {{
          !prijavljen
            ? $t('projekti.javniNaslov')
            : jeAdmin
              ? $t('projekti.sviProjekti')
              : $t('projekti.mojiProjekti')
        }}
      </div>
    </template>

    <template #top-right>
      <q-btn
        v-if="prijavljen"
        color="primary"
        icon="add"
        :label="$t('projekti.noviProjekt')"
        no-caps
        @click="otvoriDodavanje"
      />
      <q-btn flat round icon="view_column" class="q-ml-sm">
        <q-tooltip>{{ $t('projekti.stupci') }}</q-tooltip>
        <q-menu>
          <q-list dense>
            <q-item v-for="s in neobavezniStupci" :key="s.name" tag="label" v-ripple>
              <q-item-section side>
                <q-checkbox v-model="vidljiviStupci" :val="s.name" dense />
              </q-item-section>
              <q-item-section>{{ s.label }}</q-item-section>
            </q-item>
          </q-list>
        </q-menu>
      </q-btn>
      <q-btn flat round icon="refresh" :loading="ucitavanje" @click="read">
        <q-tooltip>{{ $t('katalog.osvjezi') }}</q-tooltip>
      </q-btn>
    </template>

    <!-- Naziv + šifra ispod naziva -->
    <template #body-cell-naziv="props">
      <q-td :props="props">
        <div class="text-weight-medium">{{ props.row.naziv }}</div>
        <div v-if="props.row.sifra" class="text-caption text-grey-7">{{ props.row.sifra }}</div>
      </q-td>
    </template>

    <!-- Razdoblje provedbe -->
    <template #body-cell-razdoblje="props">
      <q-td :props="props">
        {{ formatDatum(props.row.datumPocetka) }} – {{ formatDatum(props.row.rokZavrsetka) }}
      </q-td>
    </template>

    <!-- Oznake kao q-chip -->
    <template #body-cell-oznake="props">
      <q-td :props="props">
        <q-chip
          v-for="o in props.row.oznake"
          :key="o.id"
          :label="o.naziv"
          dense
          size="sm"
          color="blue-1"
          text-color="primary"
        />
        <span v-if="!props.row.oznake?.length" class="text-grey-6">–</span>
      </q-td>
    </template>

    <!-- Partneri kao q-chip -->
    <template #body-cell-partneri="props">
      <q-td :props="props">
        <q-chip
          v-for="pa in props.row.partneri"
          :key="pa.id"
          :label="pa.naziv"
          dense
          size="sm"
          outline
          color="secondary"
        />
        <span v-if="!props.row.partneri?.length" class="text-grey-6">–</span>
      </q-td>
    </template>

    <!-- Napredak zadataka (samo prijavljeni) -->
    <template #body-cell-napredak="props">
      <q-td :props="props" style="min-width: 130px">
        <template v-if="props.row.brojZadataka > 0">
          <div class="row items-center justify-between text-caption q-mb-xs">
            <span>{{ props.row.brojDovrsenih }}/{{ props.row.brojZadataka }}</span>
            <span>{{ postotakNapretka(props.row) }}%</span>
          </div>
          <q-linear-progress
            :value="props.row.brojDovrsenih / props.row.brojZadataka"
            :color="props.row.brojDovrsenih === props.row.brojZadataka ? 'positive' : 'primary'"
            rounded
            size="6px"
          />
        </template>
        <span v-else class="text-caption text-grey-6">{{ $t('projekti.nemaZadataka') }}</span>
      </q-td>
    </template>

    <!-- Status kao q-badge -->
    <template #body-cell-status="props">
      <q-td :props="props">
        <q-badge
          :color="bojaStatusaProjekta[props.value]"
          :label="$t('projekti.statusi.' + props.value)"
        />
      </q-td>
    </template>

    <!-- Akcije u retku -->
    <template #body-cell-akcije="props">
      <q-td :props="props" class="no-wrap">
        <q-btn flat round dense icon="visibility" @click="otvoriDetalje(props.row)">
          <q-tooltip>{{ $t('projekti.detalji') }}</q-tooltip>
        </q-btn>

        <template v-if="prijavljen">
          <q-btn
            flat
            round
            dense
            icon="account_tree"
            color="primary"
            @click="otvoriAktivnosti(props.row)"
          >
            <q-tooltip>{{ $t('aktivnosti.naslovKratko') }}</q-tooltip>
          </q-btn>

          <q-btn flat round dense icon="edit" @click="otvoriUredivanje(props.row)">
            <q-tooltip>{{ $t('katalog.uredi') }}</q-tooltip>
          </q-btn>

          <q-btn flat round dense icon="more_vert">
            <q-menu auto-close>
              <q-list style="min-width: 190px">
                <q-item clickable @click="otvoriIspis(props.row)">
                  <q-item-section avatar><q-icon name="print" /></q-item-section>
                  <q-item-section>{{ $t('projekti.ispis') }}</q-item-section>
                </q-item>
                <q-separator />
                <q-item clickable @click="obrisi(props.row)">
                  <q-item-section avatar><q-icon name="delete" color="negative" /></q-item-section>
                  <q-item-section>{{ $t('katalog.obrisi') }}</q-item-section>
                </q-item>
              </q-list>
            </q-menu>
          </q-btn>
        </template>
      </q-td>
    </template>
  </q-table>

  <!-- Mobitel: kartični popis (q-list) -->
  <template v-else>
    <div class="row items-center no-wrap q-mb-sm">
      <div class="text-h6 col">
        {{
          !prijavljen
            ? $t('projekti.javniNaslov')
            : jeAdmin
              ? $t('projekti.sviProjekti')
              : $t('projekti.mojiProjekti')
        }}
      </div>
      <q-btn flat round icon="refresh" :loading="ucitavanje" @click="read" />
    </div>

    <q-list v-if="redovi.length" bordered separator>
      <q-item
        v-for="p in redovi"
        :key="p.id"
        clickable
        @click="prijavljen ? otvoriAktivnosti(p) : otvoriDetalje(p)"
      >
        <q-item-section>
          <q-item-label class="text-weight-bold">{{ p.naziv }}</q-item-label>
          <q-item-label caption>
            {{ p.tip }} · {{ formatDatum(p.datumPocetka) }} – {{ formatDatum(p.rokZavrsetka) }}
          </q-item-label>
          <q-item-label caption>
            {{ $t('projekti.budzet') }}: {{ formatEuro(p.ukupniBudzet) }}
            <template v-if="jeAdmin && p.voditelj"> · {{ p.voditelj }}</template>
          </q-item-label>
        </q-item-section>

        <q-item-section side>
          <q-badge
            :color="bojaStatusaProjekta[p.status]"
            :label="$t('projekti.statusi.' + p.status)"
          />
        </q-item-section>

        <q-item-section v-if="prijavljen" side>
          <q-btn flat round dense icon="more_vert" @click.stop>
            <q-menu auto-close>
              <q-list style="min-width: 170px">
                <q-item clickable @click="otvoriDetalje(p)">
                  <q-item-section avatar><q-icon name="visibility" /></q-item-section>
                  <q-item-section>{{ $t('projekti.detalji') }}</q-item-section>
                </q-item>
                <q-item clickable @click="otvoriAktivnosti(p)">
                  <q-item-section avatar><q-icon name="account_tree" /></q-item-section>
                  <q-item-section>{{ $t('aktivnosti.naslovKratko') }}</q-item-section>
                </q-item>
                <q-item clickable @click="otvoriUredivanje(p)">
                  <q-item-section avatar><q-icon name="edit" /></q-item-section>
                  <q-item-section>{{ $t('katalog.uredi') }}</q-item-section>
                </q-item>
                <q-item clickable @click="otvoriIspis(p)">
                  <q-item-section avatar><q-icon name="print" /></q-item-section>
                  <q-item-section>{{ $t('projekti.ispis') }}</q-item-section>
                </q-item>
                <q-separator />
                <q-item clickable @click="obrisi(p)">
                  <q-item-section avatar><q-icon name="delete" color="negative" /></q-item-section>
                  <q-item-section>{{ $t('katalog.obrisi') }}</q-item-section>
                </q-item>
              </q-list>
            </q-menu>
          </q-btn>
        </q-item-section>
      </q-item>
    </q-list>
    <p v-else-if="!ucitavanje" class="text-grey-7">{{ $t('projekti.nemaProjekata') }}</p>

    <q-page-sticky v-if="prijavljen" position="bottom-right" :offset="[18, 18]">
      <q-btn fab icon="add" color="primary" @click="otvoriDodavanje" />
    </q-page-sticky>
  </template>

  <!-- Dijalog za unos / uređivanje projekta -->
  <ProjektForm v-model="prikaziFormu" :zapis="odabrani" @spremljeno="read" />

  <!-- Dijalog s detaljnim prikazom podataka projekta (dostupan i gostima) -->
  <ProjektDetaljiDialog v-model="prikaziDetalje" :projekt="odabraniDetalji" />
</template>

<script setup>
import { ref, computed, watch, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { useQuasar } from 'quasar'
import { useI18n } from 'vue-i18n'
import { api, porukaGreske } from '@/boot/axios'
import { prijavljen, jeAdmin } from '@/stores/auth'
import { formatEuro, formatDatum, bojaStatusaProjekta } from '@/utils/format'

import ProjektForm from './ProjektForm.vue'
import ProjektDetaljiDialog from './ProjektDetaljiDialog.vue'

const $q = useQuasar()
const { t } = useI18n()
const router = useRouter()

const naMobitelu = computed(() => $q.screen.lt.md)

// ----- Backend pretraživanje i filtriranje -----
const trazi = ref('')
const filterStatus = ref(null)
const filterTip = ref(null)
const samoMoji = ref(false)
const tipovi = ref([])

const opcijeStatusa = computed(() =>
  ['prijavljen', 'u_provedbi', 'zavrsen'].map((s) => ({
    value: s,
    label: t('projekti.statusi.' + s),
  })),
)

// Stupci tablice
const stupci = computed(() => [
  {
    name: 'naziv',
    required: true,
    label: t('projekti.naziv'),
    field: 'naziv',
    align: 'left',
    sortable: true,
  },
  {
    name: 'tip',
    required: true,
    label: t('projekti.tip'),
    field: 'tip',
    align: 'left',
    sortable: true,
  },
  ...(jeAdmin.value
    ? [
        {
          name: 'voditelj',
          required: true,
          label: t('projekti.voditelj'),
          field: 'voditelj',
          align: 'left',
          sortable: true,
        },
      ]
    : []),
  {
    name: 'razdoblje',
    required: true,
    label: t('projekti.razdoblje'),
    field: 'rokZavrsetka',
    align: 'left',
    sortable: true,
  },
  {
    name: 'ukupniBudzet',
    required: true,
    label: t('projekti.budzet'),
    field: 'ukupniBudzet',
    align: 'right',
    sortable: true,
    format: (v) => formatEuro(v),
  },
  {
    name: 'stopaSufinanciranja',
    label: t('projekti.sufinanciranje'),
    field: 'stopaSufinanciranja',
    align: 'right',
    sortable: true,
    format: (v) => `${v}%`,
  },
  {
    name: 'oznake',
    label: t('projekti.oznake'),
    field: 'oznake',
    align: 'left',
  },
  {
    name: 'partneri',
    label: t('projekti.partneri'),
    field: 'partneri',
    align: 'left',
  },
  ...(prijavljen.value
    ? [
        {
          name: 'napredak',
          required: true,
          label: t('projekti.napredak'),
          field: 'brojDovrsenih',
          align: 'left',
        },
      ]
    : []),
  {
    name: 'status',
    required: true,
    label: t('projekti.status'),
    field: 'status',
    align: 'left',
    sortable: true,
  },
  {
    name: 'akcije',
    required: true,
    label: '',
    field: 'id',
    align: 'right',
  },
])

const vidljiviStupci = ref(['oznake'])
const neobavezniStupci = computed(() => stupci.value.filter((s) => !s.required))

const redovi = ref([])
const ucitavanje = ref(false)

const paginacija = ref({
  sortBy: 'rokZavrsetka',
  descending: false,
  page: 1,
  rowsPerPage: 10,
  rowsNumber: 0,
})

function onRequest(props) {
  const { sortBy, descending, page, rowsPerPage } = props.pagination
  paginacija.value = { ...paginacija.value, sortBy, descending, page, rowsPerPage }
  read()
}

async function ucitajTipove() {
  try {
    const odgovor = await api.get('/tip-projekta')
    tipovi.value = odgovor.data
  } catch {
    // grešku prikazuje glavni read
  }
}

async function read() {
  ucitavanje.value = true
  try {
    const { sortBy, descending, page, rowsPerPage } = paginacija.value
    const params = {
      trazi: trazi.value || undefined,
      status: filterStatus.value || undefined,
      idTip: filterTip.value || undefined,
      samoMoji: jeAdmin.value && samoMoji.value ? 'true' : undefined,
      ...(naMobitelu.value
        ? { sortBy: 'rokZavrsetka', descending: false, rowsPerPage: 0 }
        : { sortBy, descending, page, rowsPerPage }),
    }
    const odgovor = await api.get('/projekt', { params })
    redovi.value = odgovor.data.rows
    paginacija.value.rowsNumber = odgovor.data.rowsNumber
  } catch (err) {
    $q.notify({ type: 'negative', message: porukaGreske(err, t) })
  } finally {
    ucitavanje.value = false
  }
}

onMounted(() => {
  ucitajTipove()
  read()
})

watch([trazi, filterStatus, filterTip, samoMoji], () => {
  paginacija.value.page = 1
  read()
})

function postotakNapretka(red) {
  if (!red.brojZadataka) return 0
  return Math.round((red.brojDovrsenih / red.brojZadataka) * 100)
}

// ----- Dijalozi i navigacija -----
const prikaziFormu = ref(false)
const odabrani = ref(null)

function otvoriDodavanje() {
  odabrani.value = null
  prikaziFormu.value = true
}

function otvoriUredivanje(red) {
  odabrani.value = red
  prikaziFormu.value = true
}

const prikaziDetalje = ref(false)
const odabraniDetalji = ref(null)

function otvoriDetalje(red) {
  odabraniDetalji.value = red
  prikaziDetalje.value = true
}

function otvoriAktivnosti(red) {
  router.push({ path: `/projekti/${red.id}/aktivnosti`, query: { naziv: red.naziv } })
}

function otvoriIspis(red) {
  router.push(`/projekti/${red.id}/ispis`)
}

// ----- Brisanje -----
function obrisi(red) {
  $q.dialog({
    title: t('katalog.brisanje'),
    message: t('projekti.potvrdaBrisanja', { naziv: red.naziv }),
    cancel: { label: t('katalog.odustani'), flat: true },
    ok: { label: t('katalog.obrisi'), color: 'negative' },
    persistent: true,
  }).onOk(async () => {
    try {
      await api.delete(`/projekt/${red.id}`)
      $q.notify({ type: 'positive', message: t('katalog.obrisano') })
      await read()
    } catch (err) {
      $q.notify({ type: 'negative', message: porukaGreske(err, t) })
    }
  })
}
</script>
