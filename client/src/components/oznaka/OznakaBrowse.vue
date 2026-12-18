<template>
  <!-- Katalog tematskih oznaka (podržava i select-request način za odabir iz ProjektForm) -->
  <q-table
    v-model:selected="oznaceni"
    :dense="$q.screen.lt.md"
    :title="$t('katalozi.oznake')"
    :rows="redovi"
    :columns="stupci"
    row-key="id"
    :loading="ucitavanje"
    :no-data-label="$t('katalog.nemaPodataka')"
    :pagination="{ rowsPerPage: 10 }"
    :selection="selectRequest ? 'multiple' : 'none'"
    flat
    @row-click="klikNaRedak"
  >
    <template #top>
      <div class="q-table__title">{{ $t('katalozi.oznake') }}</div>
      <q-space />
      <q-btn
        v-if="selectRequest"
        outline
        dense
        color="primary"
        icon="check"
        :label="$t('katalog.odabir')"
        no-caps
        @click="odaberi"
      />
      <q-space />
      <q-btn
        color="primary"
        icon="add"
        :label="$q.screen.lt.md ? undefined : $t('katalog.dodaj')"
        :round="$q.screen.lt.md"
        no-caps
        @click="otvoriDodavanje"
      />
      <q-btn flat round icon="refresh" class="q-ml-sm" :loading="ucitavanje" @click="read">
        <q-tooltip>{{ $t('katalog.osvjezi') }}</q-tooltip>
      </q-btn>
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

  <OznakaForm v-model="prikaziFormu" :zapis="odabrani" @spremljeno="read" />
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useQuasar } from 'quasar'
import { useI18n } from 'vue-i18n'
import { api, porukaGreske } from '@/boot/axios'
import OznakaForm from './OznakaForm.vue'

const $q = useQuasar()
const { t } = useI18n()

const props = defineProps({
  selectRequest: { type: Boolean, default: false },
  odabrane: { type: Array, default: () => [] },
})
const emit = defineEmits(['odabrano'])

const stupci = computed(() => [
  { name: 'naziv', label: t('katalog.naziv'), field: 'naziv', align: 'left', sortable: true },
  ...(props.selectRequest ? [] : [{ name: 'akcije', label: '', field: 'id', align: 'right' }]),
])

const redovi = ref([])
const ucitavanje = ref(false)
const oznaceni = ref(props.odabrane.map((o) => ({ ...o })))

async function read() {
  ucitavanje.value = true
  try {
    const odgovor = await api.get('/oznaka')
    redovi.value = odgovor.data
  } catch (err) {
    $q.notify({ type: 'negative', message: porukaGreske(err, t) })
  } finally {
    ucitavanje.value = false
  }
}

onMounted(read)

function klikNaRedak(evt, red) {
  if (!props.selectRequest) return
  if (evt.target.closest('.q-checkbox')) return
  const i = oznaceni.value.findIndex((o) => o.id === red.id)
  if (i >= 0) oznaceni.value.splice(i, 1)
  else oznaceni.value.push(red)
}

function odaberi() {
  emit(
    'odabrano',
    oznaceni.value.map((o) => ({ id: o.id, naziv: o.naziv })),
  )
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
      await api.delete(`/oznaka/${red.id}`)
      $q.notify({ type: 'positive', message: t('katalog.obrisano') })
      await read()
    } catch (err) {
      $q.notify({ type: 'negative', message: porukaGreske(err, t) })
    }
  })
}
</script>
