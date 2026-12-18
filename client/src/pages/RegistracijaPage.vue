<template>
  <q-page padding class="flex flex-center">
    <q-card class="kartica-prijava">
      <q-card-section>
        <div class="text-h5">{{ $t('auth.registracija') }}</div>
      </q-card-section>

      <q-card-section>
        <q-form class="q-gutter-md" @submit="registriraj">
          <q-input
            v-model="forma.username"
            :label="$t('auth.username')"
            outlined
            autofocus
            maxlength="50"
            :rules="[(v) => !!v?.trim() || $t('auth.greske.obavezno')]"
          />

          <q-input
            v-model="forma.email"
            :label="$t('auth.email')"
            type="email"
            outlined
            :rules="[
              (v) => !!v?.trim() || $t('auth.greske.obavezno'),
              (v) => /^\S+@\S+\.\S+$/.test(v) || $t('auth.greske.email'),
            ]"
          />

          <q-input
            v-model="forma.password"
            :label="$t('auth.lozinka')"
            :type="prikaziLozinku ? 'text' : 'password'"
            outlined
            :rules="[(v) => (v && v.length >= 6) || $t('auth.greske.kratkaLozinka')]"
          >
            <template #append>
              <q-icon
                :name="prikaziLozinku ? 'visibility_off' : 'visibility'"
                class="cursor-pointer"
                @click="prikaziLozinku = !prikaziLozinku"
              />
            </template>
          </q-input>

          <q-input
            v-model="forma.ponovljena"
            :label="$t('auth.ponoviLozinku')"
            :type="prikaziLozinku ? 'text' : 'password'"
            outlined
            :rules="[(v) => v === forma.password || $t('auth.greske.lozinkeRazlicite')]"
          />

          <q-btn
            type="submit"
            color="primary"
            class="full-width"
            :label="$t('auth.registrirajSe')"
            :loading="ucitavanje"
            no-caps
          />
        </q-form>
      </q-card-section>

      <q-card-section class="text-center">
        {{ $t('auth.imateRacun') }}
        <router-link to="/prijava">{{ $t('auth.prijaviSe') }}</router-link>
      </q-card-section>
    </q-card>
  </q-page>
</template>

<script setup>
import { ref, reactive } from 'vue'
import { useRouter } from 'vue-router'
import { useQuasar } from 'quasar'
import { useI18n } from 'vue-i18n'
import { api, porukaGreske } from '@/boot/axios'

const $q = useQuasar()
const { t } = useI18n()
const router = useRouter()

const forma = reactive({ username: '', email: '', password: '', ponovljena: '' })
const prikaziLozinku = ref(false)
const ucitavanje = ref(false)

async function registriraj() {
  ucitavanje.value = true
  try {
    await api.post('/auth/registracija', {
      username: forma.username,
      email: forma.email,
      password: forma.password,
    })
    $q.notify({ type: 'positive', message: t('auth.registracijaUspjesna') })
    router.push('/prijava')
  } catch (err) {
    $q.notify({ type: 'negative', message: porukaGreske(err, t) })
  } finally {
    ucitavanje.value = false
  }
}
</script>

<style scoped>
.kartica-prijava {
  width: 100%;
  max-width: 420px;
}
</style>
