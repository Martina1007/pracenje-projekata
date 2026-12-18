<template>
  <q-page padding class="flex flex-center">
    <q-card class="kartica-prijava">
      <q-card-section>
        <div class="text-h5">{{ $t('auth.prijava') }}</div>
      </q-card-section>

      <q-card-section>
        <q-form class="q-gutter-md" @submit="prijavi">
          <q-input
            v-model="username"
            :label="$t('auth.usernameIliEmail')"
            outlined
            autofocus
            :rules="[(v) => !!v || $t('auth.greske.obavezno')]"
          />

          <q-input
            v-model="password"
            :label="$t('auth.lozinka')"
            :type="prikaziLozinku ? 'text' : 'password'"
            outlined
            :rules="[(v) => !!v || $t('auth.greske.obavezno')]"
          >
            <template #append>
              <q-icon
                :name="prikaziLozinku ? 'visibility_off' : 'visibility'"
                class="cursor-pointer"
                @click="prikaziLozinku = !prikaziLozinku"
              />
            </template>
          </q-input>

          <q-btn
            type="submit"
            color="primary"
            class="full-width"
            :label="$t('auth.prijaviSe')"
            :loading="ucitavanje"
            no-caps
          />
        </q-form>
      </q-card-section>

      <q-card-section class="text-center">
        {{ $t('auth.nemateRacun') }}
        <router-link to="/registracija">{{ $t('auth.registrirajSe') }}</router-link>
      </q-card-section>
    </q-card>
  </q-page>
</template>

<script setup>
import { ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useQuasar } from 'quasar'
import { useI18n } from 'vue-i18n'
import { api, porukaGreske } from '@/boot/axios'
import { spremiPrijavu } from '@/stores/auth'

const $q = useQuasar()
const { t } = useI18n()
const router = useRouter()
const route = useRoute()

const username = ref('')
const password = ref('')
const prikaziLozinku = ref(false)
const ucitavanje = ref(false)

async function prijavi() {
  ucitavanje.value = true
  try {
    const { data } = await api.post('/auth/prijava', {
      username: username.value,
      password: password.value,
    })
    spremiPrijavu(data.token, data.user)
    $q.notify({ type: 'positive', message: t('auth.dobrodosli', { ime: data.user.username }) })
    router.push(route.query.povratak || '/projekti')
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
