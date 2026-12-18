<template>
  <q-layout view="hHh Lpr lFf">
    <!-- Zaglavlje -->
    <q-header elevated>
      <q-toolbar class="navigacija">
        <!-- Hamburger izbornik -->
        <q-btn flat dense round icon="menu" aria-label="Menu" @click="toggleLeftDrawer" />

        <q-toolbar-title>
          <router-link to="/" class="naslov-app">
            <q-icon name="euro_symbol" size="sm" color="accent" />
            <span>{{ $t('app.naslov') }}</span>
          </router-link>
        </q-toolbar-title>

        <!-- Brzi odabir jezika u zaglavlju (na većim ekranima) -->
        <q-btn-toggle
          v-if="!$q.screen.lt.sm"
          v-model="postavke.jezik"
          :options="jezici"
          flat
          dense
          color="grey-4"
          toggle-color="accent"
          class="q-mr-xs"
        />

        <!-- Brzi gumb za svijetli / tamni način -->
        <q-btn
          flat
          dense
          round
          :icon="$q.dark.isActive ? 'light_mode' : 'dark_mode'"
          class="q-mr-xs"
          @click="postavke.tamniNacin = !postavke.tamniNacin"
        >
          <q-tooltip>
            {{ $q.dark.isActive ? $t('postavke.svijetliNacin') : $t('postavke.tamniNacin') }}
          </q-tooltip>
        </q-btn>

        <!-- Gumb za prijavu (kad korisnik nije prijavljen) -->
        <q-btn
          v-if="!prijavljen"
          flat
          dense
          no-caps
          icon="login"
          :label="$q.screen.lt.sm ? undefined : $t('auth.prijava')"
          to="/prijava"
          class="q-mr-xs"
        />

        <!-- Korisnički izbornik (profil / jezik / tema / odjava) -->
        <q-btn
          flat
          dense
          round
          :icon="prijavljen ? 'account_circle' : 'more_vert'"
          aria-label="Korisnički izbornik"
        >
          <q-menu anchor="bottom right" self="top right">
            <q-list style="min-width: 230px">
              <template v-if="prijavljen">
                <q-item>
                  <q-item-section avatar>
                    <q-icon name="account_circle" color="primary" />
                  </q-item-section>
                  <q-item-section>
                    <q-item-label class="text-weight-bold">{{ auth.user.username }}</q-item-label>
                    <q-item-label caption>
                      {{ $t('auth.uloga') }}: {{ $t('auth.uloge.' + auth.user.uloga) }}
                    </q-item-label>
                  </q-item-section>
                </q-item>
                <q-separator />
              </template>

              <q-item>
                <q-item-section avatar><q-icon name="translate" /></q-item-section>
                <q-item-section>
                  <q-btn-toggle
                    v-model="postavke.jezik"
                    :options="jezici"
                    flat
                    dense
                    toggle-color="primary"
                  />
                </q-item-section>
              </q-item>

              <q-item clickable @click="postavke.tamniNacin = !postavke.tamniNacin">
                <q-item-section avatar>
                  <q-icon :name="$q.dark.isActive ? 'light_mode' : 'dark_mode'" />
                </q-item-section>
                <q-item-section>
                  {{ $q.dark.isActive ? $t('postavke.svijetliNacin') : $t('postavke.tamniNacin') }}
                </q-item-section>
              </q-item>

              <template v-if="prijavljen">
                <q-separator />
                <q-item v-close-popup clickable @click="odjavi">
                  <q-item-section avatar><q-icon name="logout" color="negative" /></q-item-section>
                  <q-item-section>{{ $t('auth.odjava') }}</q-item-section>
                </q-item>
              </template>
            </q-list>
          </q-menu>
        </q-btn>
      </q-toolbar>
    </q-header>

    <!-- Bočni izbornik (q-drawer) -->
    <q-drawer v-model="leftDrawerOpen" show-if-above bordered>
      <q-list>
        <div class="row items-center no-wrap">
          <q-item-label header class="col">{{ $t('izbornik.naslov') }}</q-item-label>
          <q-btn
            v-if="$q.screen.lt.md"
            flat
            dense
            round
            icon="close"
            aria-label="Zatvori"
            class="q-mr-sm"
            @click="leftDrawerOpen = false"
          />
        </div>

        <template v-for="stavka in stavkeIzbornika" :key="stavka.label">
          <q-expansion-item
            v-if="stavka.podstavke"
            :icon="stavka.icon"
            :label="$t(stavka.label)"
            :caption="$t(stavka.caption)"
          >
            <IzbornikStavka
              v-for="pod in stavka.podstavke"
              :key="pod.link"
              :label="$t(pod.label)"
              :link="pod.link"
              :icon="pod.icon"
              :razina="0.5"
            />
          </q-expansion-item>

          <IzbornikStavka
            v-else
            :label="$t(stavka.label)"
            :caption="$t(stavka.caption)"
            :link="stavka.link"
            :icon="stavka.icon"
          />
        </template>
      </q-list>
    </q-drawer>

    <!-- Sadržaj stranica -->
    <q-page-container>
      <router-view />
    </q-page-container>
  </q-layout>
</template>

<script setup>
import { ref, computed, watchEffect } from 'vue'
import { useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { useQuasar } from 'quasar'
import IzbornikStavka from '@/components/IzbornikStavka.vue'
import { auth, prijavljen, jeAdmin, odjava } from '@/stores/auth'
import { postavke } from '@/stores/postavke'

const router = useRouter()
const { locale } = useI18n({ useScope: 'global' })
const $q = useQuasar()

// Primjena spremljene teme i jezika
watchEffect(() => {
  $q.dark.set(postavke.tamniNacin)
  locale.value = postavke.jezik
})

const jezici = [
  { label: 'HR', value: 'hr' },
  { label: 'EN', value: 'en-US' },
]

function odjavi() {
  odjava()
  router.push('/')
}

const sveStavke = [
  { label: 'izbornik.pocetna', caption: 'izbornik.pocetnaOpis', icon: 'dashboard', link: '/' },
  {
    label: 'izbornik.projekti',
    caption: 'izbornik.projektiOpis',
    icon: 'folder_special',
    link: '/projekti',
  },
  {
    label: 'izbornik.zadaci',
    caption: 'izbornik.zadaciOpis',
    icon: 'task_alt',
    link: '/zadaci',
    trebaPrijava: true,
  },
  {
    label: 'izbornik.katalozi',
    caption: 'izbornik.kataloziOpis',
    icon: 'category',
    trebaPrijava: true,
    podstavke: [
      { label: 'katalozi.tipProjekta', icon: 'workspaces', link: '/katalozi/tip-projekta' },
      { label: 'katalozi.oznake', icon: 'sell', link: '/katalozi/oznake' },
      { label: 'katalozi.partneri', icon: 'handshake', link: '/katalozi/partneri' },
    ],
  },
  {
    label: 'izbornik.postavke',
    caption: 'izbornik.postavkeOpis',
    icon: 'settings',
    link: '/postavke',
  },
  {
    label: 'izbornik.oAplikaciji',
    caption: 'izbornik.oAplikacijiOpis',
    icon: 'info',
    link: '/o-aplikaciji',
  },
]

const stavkeIzbornika = computed(() =>
  sveStavke.filter((s) => (!s.trebaPrijava || prijavljen.value) && (!s.samoAdmin || jeAdmin.value)),
)

const leftDrawerOpen = ref(false)
function toggleLeftDrawer() {
  leftDrawerOpen.value = !leftDrawerOpen.value
}
</script>
