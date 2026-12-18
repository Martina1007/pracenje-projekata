<template>
  <!-- Dijalog za dodavanje i uređivanje projektne aktivnosti -->
  <q-dialog v-model="prikazi">
    <q-card class="dijalog">
      <q-form @submit="spremi">
        <q-card-section>
          <div class="text-h6">
            {{ forma.id ? $t('aktivnosti.uredi') : $t('aktivnosti.dodaj') }}
          </div>
        </q-card-section>

        <q-card-section class="row q-col-gutter-sm">
          <div class="col-4">
            <q-input
              v-model.number="forma.rbr"
              :label="$t('aktivnosti.rbr')"
              type="number"
              min="1"
              outlined
              dense
              :rules="[(v) => (Number.isInteger(v) && v >= 1) || $t('greske.neispravanBroj')]"
            />
          </div>

          <div class="col-8">
            <q-input
              v-model="forma.naziv"
              :label="$t('aktivnosti.naziv')"
              outlined
              dense
              autofocus
              maxlength="255"
              :rules="[(v) => !!v?.trim() || $t('greske.obavezno')]"
            />
          </div>

          <div class="col-6">
            <q-input
              v-model.number="forma.budzet"
              :label="$t('aktivnosti.budzet')"
              suffix="€"
              type="number"
              step="0.01"
              min="0"
              outlined
              dense
              :rules="[(v) => (typeof v === 'number' && v >= 0) || $t('greske.neispravanBroj')]"
            />
          </div>

          <div class="col-6">
            <q-input
              v-model.number="forma.utroseno"
              :label="$t('aktivnosti.utroseno')"
              suffix="€"
              type="number"
              step="0.01"
              min="0"
              outlined
              dense
              :rules="[(v) => (typeof v === 'number' && v >= 0) || $t('greske.neispravanBroj')]"
            />
          </div>
        </q-card-section>

        <q-card-actions align="right" class="q-px-md q-pb-md">
          <q-btn v-close-popup flat :label="$t('katalog.odustani')" />
          <q-btn type="submit" color="primary" :label="$t('katalog.spremi')" :loading="spremanje" />
        </q-card-actions>
      </q-form>
    </q-card>
  </q-dialog>
</template>

<script setup>
import { ref, reactive, watch } from 'vue'
import { useQuasar } from 'quasar'
import { useI18n } from 'vue-i18n'
import { api, porukaGreske } from '@/boot/axios'

const $q = useQuasar()
const { t } = useI18n()

const prikazi = defineModel({ type: Boolean, default: false })
const props = defineProps({
  zapis: { type: Object, default: null },
  idProjekta: { type: Number, required: true },
  sljedeciRbr: { type: Number, default: 1 },
})
const emit = defineEmits(['spremljeno'])

const forma = reactive({ id: null, rbr: 1, naziv: '', budzet: 0, utroseno: 0 })
const spremanje = ref(false)

watch(prikazi, (otvoren) => {
  if (otvoren) {
    forma.id = props.zapis?.id ?? null
    forma.rbr = props.zapis?.rbr ?? props.sljedeciRbr
    forma.naziv = props.zapis?.naziv ?? ''
    forma.budzet = Number(props.zapis?.budzet ?? 0)
    forma.utroseno = Number(props.zapis?.utroseno ?? 0)
  }
})

async function spremi() {
  spremanje.value = true
  const payload = {
    rbr: forma.rbr,
    naziv: forma.naziv,
    budzet: forma.budzet,
    utroseno: forma.utroseno,
  }
  try {
    if (forma.id) {
      await api.put(`/projekt/${props.idProjekta}/aktivnosti/${forma.id}`, payload)
    } else {
      await api.post(`/projekt/${props.idProjekta}/aktivnosti`, payload)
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
