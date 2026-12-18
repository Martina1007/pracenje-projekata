<template>
  <q-page padding>
    <div class="kartica">
      <h5 class="q-mt-none q-mb-md">{{ $t('postavke.naslov') }}</h5>

      <q-list bordered separator>
        <q-item>
          <q-item-section avatar><q-icon name="translate" /></q-item-section>
          <q-item-section>{{ $t('postavke.jezik') }}</q-item-section>
          <q-item-section side>
            <q-btn-toggle
              v-model="postavke.jezik"
              :options="jezici"
              flat
              dense
              toggle-color="primary"
            />
          </q-item-section>
        </q-item>

        <q-item tag="label">
          <q-item-section avatar><q-icon name="dark_mode" /></q-item-section>
          <q-item-section>{{ $t('postavke.tamniNacin') }}</q-item-section>
          <q-item-section side><q-toggle v-model="postavke.tamniNacin" /></q-item-section>
        </q-item>

        <q-item>
          <q-item-section avatar><q-icon name="dns" /></q-item-section>
          <q-item-section>
            <q-input
              v-model="postavke.adresaServera"
              :label="$t('postavke.adresaServera')"
              :placeholder="zadanaAdresaServera"
              :hint="$t('postavke.adresaServeraOpis')"
              stack-label
              clearable
              dense
              hide-bottom-space
              @clear="postavke.adresaServera = ''"
            />
          </q-item-section>
          <q-item-section side>
            <q-btn flat round icon="wifi_find" :loading="provjera" @click="provjeriVezu">
              <q-tooltip>{{ $t('postavke.provjeriVezu') }}</q-tooltip>
            </q-btn>
          </q-item-section>
        </q-item>
      </q-list>
    </div>
  </q-page>
</template>

<script setup>
import { ref } from 'vue'
import { useQuasar } from 'quasar'
import { useI18n } from 'vue-i18n'
import { postavke, zadanaAdresaServera } from '@/stores/postavke'
import { adresaServera } from '@/boot/axios'

const $q = useQuasar()
const { t } = useI18n()

const jezici = [
  { label: 'HR', value: 'hr' },
  { label: 'EN', value: 'en-US' },
]

const provjera = ref(false)

async function provjeriVezu() {
  provjera.value = true
  try {
    const odgovor = await fetch(adresaServera() + '/')
    if (!odgovor.ok) throw new Error()
    $q.notify({
      type: 'positive',
      message: t('postavke.vezaUspjela', { adresa: adresaServera() }),
    })
  } catch {
    $q.notify({
      type: 'negative',
      message: t('postavke.vezaNijeUspjela', { adresa: adresaServera() }),
    })
  } finally {
    provjera.value = false
  }
}
</script>
