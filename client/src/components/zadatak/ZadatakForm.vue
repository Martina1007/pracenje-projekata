<template>
  <!-- Dijalog za unos i uređivanje zadatka -->
  <q-dialog v-model="prikazi">
    <q-card class="dijalog">
      <q-form @submit="spremi">
        <q-card-section>
          <div class="text-h6">
            {{ forma.id ? $t('zadaci.uredi') : $t('zadaci.dodaj') }}
          </div>
        </q-card-section>

        <q-card-section class="q-gutter-y-sm">
          <q-input
            v-model="forma.naziv"
            :label="$t('zadaci.naziv')"
            outlined
            dense
            autofocus
            maxlength="255"
            :rules="[(v) => !!v?.trim() || $t('greske.obavezno')]"
          />

          <q-input
            v-model="forma.rokIzvrsenja"
            :label="$t('zadaci.rok')"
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
                  <q-date v-model="forma.rokIzvrsenja" mask="YYYY-MM-DD">
                    <div class="row items-center justify-end">
                      <q-btn v-close-popup :label="$t('katalog.zatvori')" color="primary" flat />
                    </div>
                  </q-date>
                </q-popup-proxy>
              </q-icon>
            </template>
          </q-input>

          <q-field
            :model-value="forma.prioritet"
            :label="$t('zadaci.prioritet')"
            stack-label
            outlined
            dense
          >
            <template #control>
              <q-option-group
                v-model="forma.prioritet"
                :options="opcijePrioriteta"
                type="radio"
                inline
                dense
              />
            </template>
          </q-field>

          <q-input
            v-model="forma.opisZadatka"
            :label="$t('zadaci.opis')"
            type="textarea"
            outlined
            autogrow
            :input-style="{ minHeight: '3.5em' }"
          />

          <q-toggle
            v-model="forma.dovrsen"
            :label="$t('zadaci.oznacenKaoDovrsen')"
            color="positive"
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
import { ref, reactive, computed, watch } from 'vue'
import { useQuasar } from 'quasar'
import { useI18n } from 'vue-i18n'
import { api, porukaGreske } from '@/boot/axios'

const $q = useQuasar()
const { t } = useI18n()

const prikazi = defineModel({ type: Boolean, default: false })
const props = defineProps({
  zapis: { type: Object, default: null },
  idProjekta: { type: Number, required: true },
  idAktivnosti: { type: Number, required: true },
})
const emit = defineEmits(['spremljeno'])

const forma = reactive({
  id: null,
  naziv: '',
  opisZadatka: '',
  rokIzvrsenja: '',
  prioritet: 'srednji',
  dovrsen: false,
})
const spremanje = ref(false)

const opcijePrioriteta = computed(() =>
  ['nizak', 'srednji', 'visok'].map((p) => ({
    value: p,
    label: t('zadaci.prioriteti.' + p),
  })),
)

watch(prikazi, (otvoren) => {
  if (otvoren) {
    const danas = new Date().toISOString().slice(0, 10)
    forma.id = props.zapis?.id ?? null
    forma.naziv = props.zapis?.naziv ?? ''
    forma.opisZadatka = props.zapis?.opisZadatka ?? ''
    forma.rokIzvrsenja = props.zapis?.rokIzvrsenja
      ? String(props.zapis.rokIzvrsenja).slice(0, 10)
      : danas
    forma.prioritet = props.zapis?.prioritet ?? 'srednji'
    forma.dovrsen = Boolean(props.zapis?.dovrsen ?? false)
  }
})

async function spremi() {
  spremanje.value = true
  const payload = {
    naziv: forma.naziv,
    opisZadatka: forma.opisZadatka,
    rokIzvrsenja: forma.rokIzvrsenja,
    prioritet: forma.prioritet,
    dovrsen: forma.dovrsen,
  }
  const baza = `/projekt/${props.idProjekta}/aktivnosti/${props.idAktivnosti}/zadaci`
  try {
    if (forma.id) {
      await api.put(`${baza}/${forma.id}`, payload)
    } else {
      await api.post(baza, payload)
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
