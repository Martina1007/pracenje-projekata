<template>
  <!-- Tablica zadataka unutar jedne aktivnosti (prikazana u dijalogu) -->
  <div class="row q-col-gutter-sm items-center q-mb-sm">
    <div class="col-12 col-sm-6">
      <q-input
        v-model="trazi"
        :label="$t('zadaci.pretrazi')"
        outlined
        dense
        clearable
        debounce="300"
        hide-bottom-space
      >
        <template #prepend><q-icon name="search" /></template>
      </q-input>
    </div>
    <div class="col-12 col-sm-6">
      <q-btn-toggle
        v-model="filterDovrsen"
        :options="opcijeFiltera"
        spread
        no-caps
        unelevated
        toggle-color="primary"
        color="grey-3"
        text-color="dark"
        dense
      />
    </div>
  </div>

  <q-table
    :title="$t('zadaci.naslov', { aktivnost: nazivAktivnosti })"
    :rows="redovi"
    :columns="stupci"
    row-key="id"
    :loading="ucitavanje"
    :no-data-label="$t('katalog.nemaPodataka')"
    :pagination="{ rowsPerPage: 10 }"
    class="tablica-mali-naslov"
    flat
  >
    <template #top-right>
      <q-btn
        color="primary"
        icon="add"
        :label="$t('zadaci.dodaj')"
        no-caps
        @click="otvoriDodavanje"
      />
      <q-btn flat round icon="refresh" class="q-ml-xs" :loading="ucitavanje" @click="read">
        <q-tooltip>{{ $t('katalog.osvjezi') }}</q-tooltip>
      </q-btn>
    </template>

    <!-- Brzo označavanje dovršenosti (BOOLEAN) -->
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

    <!-- Naziv + kratki opis -->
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

    <!-- Prioritet (ENUM) -->
    <template #body-cell-prioritet="props">
      <q-td :props="props">
        <q-badge
          :color="bojaPrioriteta[props.value]"
          :label="$t('zadaci.prioriteti.' + props.value)"
        />
      </q-td>
    </template>

    <!-- Rok s oznakom kašnjenja -->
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
    v-model="prikaziFormu"
    :zapis="odabrani"
    :id-projekta="idProjekta"
    :id-aktivnosti="idAktivnosti"
    @spremljeno="nakonPromjene"
  />
</template>

<script setup>
import { ref, computed, watch, onMounted } from 'vue'
import { useQuasar } from 'quasar'
import { useI18n } from 'vue-i18n'
import { api, porukaGreske } from '@/boot/axios'
import { formatDatum, statusRoka, bojaPrioriteta } from '@/utils/format'
import ZadatakForm from './ZadatakForm.vue'

const $q = useQuasar()
const { t } = useI18n()

const props = defineProps({
  idProjekta: { type: Number, required: true },
  idAktivnosti: { type: Number, required: true },
  nazivAktivnosti: { type: String, default: '' },
})
const emit = defineEmits(['promjena'])

const trazi = ref('')
const filterDovrsen = ref('svi')
const redovi = ref([])
const ucitavanje = ref(false)

const opcijeFiltera = computed(() => [
  { label: t('zadaci.filteri.svi'), value: 'svi' },
  { label: t('zadaci.filteri.nedovrseni'), value: '0' },
  { label: t('zadaci.filteri.dovrseni'), value: '1' },
])

const stupci = computed(() => [
  { name: 'dovrsen', label: t('zadaci.dovrsen'), field: 'dovrsen', align: 'center' },
  { name: 'naziv', label: t('zadaci.naziv'), field: 'naziv', align: 'left', sortable: true },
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

async function read() {
  ucitavanje.value = true
  try {
    const params = {
      trazi: trazi.value || undefined,
      dovrsen: filterDovrsen.value === 'svi' ? undefined : filterDovrsen.value,
    }
    const odgovor = await api.get(
      `/projekt/${props.idProjekta}/aktivnosti/${props.idAktivnosti}/zadaci`,
      { params },
    )
    redovi.value = odgovor.data
  } catch (err) {
    $q.notify({ type: 'negative', message: porukaGreske(err, t) })
  } finally {
    ucitavanje.value = false
  }
}

onMounted(read)
watch([trazi, filterDovrsen], read)
watch(() => props.idAktivnosti, read)

async function nakonPromjene() {
  await read()
  emit('promjena')
}

async function promijeniDovrsen(red, novaVrijednost) {
  try {
    await api.patch(
      `/projekt/${props.idProjekta}/aktivnosti/${props.idAktivnosti}/zadaci/${red.id}/dovrsen`,
      { dovrsen: novaVrijednost },
    )
    red.dovrsen = novaVrijednost
    emit('promjena')
    if (filterDovrsen.value !== 'svi') await read()
  } catch (err) {
    $q.notify({ type: 'negative', message: porukaGreske(err, t) })
  }
}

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

function obrisi(red) {
  $q.dialog({
    title: t('katalog.brisanje'),
    message: t('katalog.potvrdaBrisanja', { naziv: red.naziv }),
    cancel: { label: t('katalog.odustani'), flat: true },
    ok: { label: t('katalog.obrisi'), color: 'negative' },
    persistent: true,
  }).onOk(async () => {
    try {
      await api.delete(
        `/projekt/${props.idProjekta}/aktivnosti/${props.idAktivnosti}/zadaci/${red.id}`,
      )
      $q.notify({ type: 'positive', message: t('katalog.obrisano') })
      await nakonPromjene()
    } catch (err) {
      $q.notify({ type: 'negative', message: porukaGreske(err, t) })
    }
  })
}
</script>
