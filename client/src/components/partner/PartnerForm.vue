<template>
  <q-dialog v-model="prikazi">
    <q-card class="dijalog">
      <q-form @submit="spremi">
        <q-card-section>
          <div class="text-h6">
            {{ forma.id ? $t('katalog.uredi') : $t('katalog.dodaj') }}
          </div>
        </q-card-section>

        <q-card-section class="q-gutter-y-sm">
          <q-input
            v-model="forma.naziv"
            :label="$t('katalog.naziv')"
            outlined
            dense
            autofocus
            maxlength="255"
            :rules="[(v) => !!v?.trim() || $t('greske.obavezno')]"
          />

          <div class="row q-col-gutter-sm">
            <div class="col-6">
              <q-input
                v-model="forma.drzava"
                :label="$t('partneri.drzava')"
                outlined
                dense
                maxlength="100"
              />
            </div>
            <div class="col-6">
              <q-input
                v-model="forma.grad"
                :label="$t('partneri.grad')"
                outlined
                dense
                maxlength="100"
              />
            </div>
          </div>

          <q-input
            v-model="forma.kontakt"
            :label="$t('partneri.kontakt')"
            outlined
            dense
            maxlength="255"
          />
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
})
const emit = defineEmits(['spremljeno'])

const forma = reactive({ id: null, naziv: '', drzava: '', grad: '', kontakt: '' })
const spremanje = ref(false)

watch(prikazi, (otvoren) => {
  if (otvoren) {
    forma.id = props.zapis?.id ?? null
    forma.naziv = props.zapis?.naziv ?? ''
    forma.drzava = props.zapis?.drzava ?? ''
    forma.grad = props.zapis?.grad ?? ''
    forma.kontakt = props.zapis?.kontakt ?? ''
  }
})

async function spremi() {
  spremanje.value = true
  const payload = {
    naziv: forma.naziv,
    drzava: forma.drzava,
    grad: forma.grad,
    kontakt: forma.kontakt,
  }
  try {
    if (forma.id) {
      await api.put(`/partner/${forma.id}`, payload)
    } else {
      await api.post('/partner', payload)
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
