<template>
  <!-- Objedinjeni pregled svih zadataka kroz sve projekte s backend pretraživanjem -->
  <div class="row q-col-gutter-sm items-center q-mb-md">
    <div class="col-12 col-sm-4">
      <q-input
        v-model="trazi"
        :label="$t('zadaci.pretraziSve')"
        outlined
        dense
        clearable
        debounce="350"
        hide-bottom-space
      >
        <template #prepend><q-icon name="search" /></template>
      </q-input>
    </div>

    <div class="col-6 col-sm-3">
      <q-select
        v-model="filterProjekt"
        :options="projekti"
        option-value="id"
        option-label="naziv"
        emit-value
        map-options
        clearable
        outlined
        dense
        hide-bottom-space
        :label="$t('zadaci.projekt')"
      />
    </div>

    <div class="col-6 col-sm-2">
      <q-select
        v-model="filterPrioritet"
        :options="opcijePrioriteta"
        emit-value
        map-options
        clearable
        outlined
        dense
        hide-bottom-space
        :label="$t('zadaci.prioritet')"
      />
    </div>

    <div class="col-6 col-sm-3">
      <q-select
        v-model="filterDovrsen"
        :options="opcijeDovrsen"
        emit-value
        map-options
        outlined
        dense
        hide-bottom-space
        :label="$t('zadaci.stanje')"
      />
    </div>

    <div class="col-6 col-sm-12">
      <q-toggle v-model="samoKasni" color="negative" :label="$t('zadaci.samoKasni')" dense />
    </div>
  </div>

  <q-table
    :title="$t('zadaci.sviZadaci')"
    :rows="redovi"
    :columns="stupci"
    row-key="id"
    :loading="ucitavanje"
    :no-data-label="$t('katalog.nemaPodataka')"
    :pagination="{ rowsPerPage: 15 }"
    flat
  >
    <template #top-right>
      <q-btn flat round icon="refresh" :loading="ucitavanje" @click="read">
        <q-tooltip>{{ $t('katalog.osvjezi') }}</q-tooltip>
      </q-btn>
    </template>

    <template #body-cell-dovrsen="props">
      <q-td :props="props">
        <q-checkbox
          :model-value="props.row.dovrsen"
          color="positive"
          dense
          @update:model-value="(v) => promijeniDovrsen(props.row, v)"
        />
      </q-td>
    </template>

    <template #body-cell-naziv="props">
      <q-td :props="props">
        <div :class="{ 'text-strike text-grey-6': props.row.dovrsen }" class="text-weight-medium">
          {{ props.row.naziv }}
        </div>
        <div v-if="props.row.opisZadatka" class="text-caption text-grey-7">
          {{ props.row.opisZadatka }}
        </div>
      </q-td>
    </template>

    <template #body-cell-projekt="props">
      <q-td :props="props">
        <router-link
          :to="{
            path: `/projekti/${props.row.idProjekta}/aktivnosti`,
            query: { naziv: props.row.projekt },
          }"
          class="text-primary text-weight-medium"
          style="text-decoration: none"
        >
          {{ props.row.projekt }}
        </router-link>
        <div class="text-caption text-grey-7">
          {{ props.row.rbrAktivnosti }}. {{ props.row.aktivnost }}
        </div>
      </q-td>
    </template>

    <template #body-cell-prioritet="props">
      <q-td :props="props">
        <q-badge
          :color="bojaPrioriteta[props.value]"
          :label="$t('zadaci.prioriteti.' + props.value)"
        />
      </q-td>
    </template>

    <template #body-cell-rokIzvrsenja="props">
      <q-td :props="props" class="no-wrap">
        <span>{{ formatDatum(props.value) }}</span>
        <q-badge
          v-if="statusRoka(props.value, props.row.dovrsen) === 'kasni'"
          color="negative"
          :label="$t('zadaci.kasni')"
          class="q-ml-xs"
        />
        <q-badge
          v-else-if="statusRoka(props.value, props.row.dovrsen) === 'uskoro'"
          color="warning"
          :label="$t('zadaci.uskoro')"
          class="q-ml-xs"
        />
      </q-td>
    </template>

    <template #body-cell-akcije="props">
      <q-td :props="props" class="no-wrap">
        <q-btn flat round dense icon="edit" @click="otvoriUredivanje(props.row)">
          <q-tooltip>{{ $t('katalog.uredi') }}</q-tooltip>
        </q-btn>
        <q-btn flat round dense icon="delete" color="negative" @click="obrisi(props.row)">
          <q-tooltip>{{ $t('katalog.obrisi') }}</q-tooltip>
        </q-btn>
      </q-td>
    </template>
  </q-table>

  <ZadatakForm
    v-if="odabrani"
    v-model="prikaziFormu"
    :zapis="odabrani"
    :id-projekta="odabrani.idProjekta"
    :id-aktivnosti="odabrani.idAktivnosti"
    @spremljeno="read"
  />
</template>

<script setup>
import { ref, computed, watch, onMounted } from 'vue'
import { useQuasar } from 'quasar'
import { useI18n } from 'vue-i18n'
import { api, porukaGreske } from '@/boot/axios'
import { jeAdmin } from '@/stores/auth'
import { formatDatum, statusRoka, bojaPrioriteta } from '@/utils/format'
import ZadatakForm from './ZadatakForm.vue'

const $q = useQuasar()
const { t } = useI18n()

const trazi = ref('')
const filterProjekt = ref(null)
const filterPrioritet = ref(null)
const filterDovrsen = ref('0')
const samoKasni = ref(false)
const projekti = ref([])

const redovi = ref([])
const ucitavanje = ref(false)

const opcijePrioriteta = computed(() =>
  ['nizak', 'srednji', 'visok'].map((p) => ({
    value: p,
    label: t('zadaci.prioriteti.' + p),
  })),
)

const opcijeDovrsen = computed(() => [
  { value: 'svi', label: t('zadaci.filteri.svi') },
  { value: '0', label: t('zadaci.filteri.nedovrseni') },
  { value: '1', label: t('zadaci.filteri.dovrseni') },
])

const stupci = computed(() => [
  { name: 'dovrsen', label: t('zadaci.dovrsen'), field: 'dovrsen', align: 'center' },
  { name: 'naziv', label: t('zadaci.naziv'), field: 'naziv', align: 'left', sortable: true },
  {
    name: 'projekt',
    label: t('zadaci.projektIAktivnost'),
    field: 'projekt',
    align: 'left',
    sortable: true,
  },
  ...(jeAdmin.value
    ? [
        {
          name: 'voditelj',
          label: t('projekti.voditelj'),
          field: 'voditelj',
          align: 'left',
          sortable: true,
        },
      ]
    : []),
  {
    name: 'prioritet',
    label: t('zadaci.prioritet'),
    field: 'prioritet',
    align: 'left',
    sortable: true,
  },
  {
    name: 'rokIzvrsenja',
    label: t('zadaci.rok'),
    field: 'rokIzvrsenja',
    align: 'left',
    sortable: true,
  },
  { name: 'akcije', label: '', field: 'id', align: 'right' },
])

async function ucitajProjekte() {
  try {
    const odgovor = await api.get('/projekt', { params: { rowsPerPage: 0 } })
    projekti.value = odgovor.data.rows
  } catch {
    // grešku prikazuje glavni read
  }
}

async function read() {
  ucitavanje.value = true
  try {
    const params = {
      trazi: trazi.value || undefined,
      idProjekta: filterProjekt.value || undefined,
      prioritet: filterPrioritet.value || undefined,
      dovrsen: filterDovrsen.value === 'svi' ? undefined : filterDovrsen.value,
      samoKasni: samoKasni.value ? 'true' : undefined,
    }
    const odgovor = await api.get('/zadaci', { params })
    redovi.value = odgovor.data
  } catch (err) {
    $q.notify({ type: 'negative', message: porukaGreske(err, t) })
  } finally {
    ucitavanje.value = false
  }
}

onMounted(() => {
  ucitajProjekte()
  read()
})

watch([trazi, filterProjekt, filterPrioritet, filterDovrsen, samoKasni], read)

async function promijeniDovrsen(red, novaVrijednost) {
  try {
    await api.patch(
      `/projekt/${red.idProjekta}/aktivnosti/${red.idAktivnosti}/zadaci/${red.id}/dovrsen`,
      { dovrsen: novaVrijednost },
    )
    red.dovrsen = novaVrijednost
    if (filterDovrsen.value !== 'svi' || samoKasni.value) await read()
  } catch (err) {
    $q.notify({ type: 'negative', message: porukaGreske(err, t) })
  }
}

const prikaziFormu = ref(false)
const odabrani = ref(null)

function otvoriUredivanje(red) {
  odabrani.value = red
  prikaziFormu.value = true
}

function obrisi(red) {
  $q.dialog({
    title: t('katalog.brisanje'),
    message: t('katalog.potvrdaBrisanja', { naziv: red.naziv }),
    cancel: { label: t('katalog.odustani'), flat: true },
    ok: { label: t('katalog.obrisi'), color: 'negative' },
    persistent: true,
  }).onOk(async () => {
    try {
      await api.delete(`/projekt/${red.idProjekta}/aktivnosti/${red.idAktivnosti}/zadaci/${red.id}`)
      $q.notify({ type: 'positive', message: t('katalog.obrisano') })
      await read()
    } catch (err) {
      $q.notify({ type: 'negative', message: porukaGreske(err, t) })
    }
  })
}
</script>
