<template>
  <q-page padding>
    <div class="kartica kartica-siroka">
      <div class="row items-center justify-between q-mb-md">
        <div>
          <h4 class="q-mt-none q-mb-xs">{{ $t('pocetna.dobrodosli') }}</h4>
          <p class="text-grey-7 q-mb-none">
            {{
              !prijavljen
                ? $t('pocetna.opisGost')
                : jeAdmin
                  ? $t('pocetna.opisAdmin')
                  : $t('pocetna.opisKorisnik')
            }}
          </p>
        </div>
        <div class="q-gutter-sm q-mt-sm">
          <q-btn
            unelevated
            color="primary"
            icon="folder_special"
            to="/projekti"
            :label="$t('pocetna.pregledajProjekte')"
            no-caps
          />
          <q-btn
            v-if="prijavljen"
            outline
            color="primary"
            icon="task_alt"
            to="/zadaci"
            :label="$t('pocetna.pregledajZadatke')"
            no-caps
          />
          <q-btn
            v-else
            outline
            color="primary"
            icon="login"
            to="/prijava"
            :label="$t('auth.prijava')"
            no-caps
          />
        </div>
      </div>

      <q-separator class="q-my-md" />

      <!-- KPI kartice s podacima iz baze -->
      <div v-if="statistika" class="row q-col-gutter-md">
        <div class="col-12 col-sm-6 col-md-3">
          <div class="kpi-kartica">
            <div class="text-caption text-grey-7">{{ $t('pocetna.kpi.ukupnoProjekata') }}</div>
            <div class="text-h4 text-primary q-mt-xs">{{ statistika.ukupnoProjekata }}</div>
            <div class="text-caption text-grey-7 q-mt-xs">
              {{ $t('projekti.statusi.prijavljen') }}: {{ statistika.prijavljen }} ·
              {{ $t('projekti.statusi.u_provedbi') }}: {{ statistika.u_provedbi }} ·
              {{ $t('projekti.statusi.zavrsen') }}: {{ statistika.zavrsen }}
            </div>
          </div>
        </div>

        <div class="col-12 col-sm-6 col-md-3">
          <div class="kpi-kartica" style="border-left-color: #d4a017">
            <div class="text-caption text-grey-7">{{ $t('pocetna.kpi.ukupniBudzet') }}</div>
            <div class="text-h5 q-mt-xs text-weight-bold">
              {{ formatEuro(statistika.ukupniBudzet) }}
            </div>
            <div v-if="prijavljen" class="text-caption text-grey-7 q-mt-xs">
              {{ $t('aktivnosti.utroseno') }}: {{ formatEuro(statistika.ukupnoUtroseno) }}
            </div>
          </div>
        </div>

        <div v-if="prijavljen" class="col-12 col-sm-6 col-md-3">
          <div class="kpi-kartica" style="border-left-color: #1f8b4c">
            <div class="text-caption text-grey-7">{{ $t('pocetna.kpi.zadaci') }}</div>
            <div class="text-h4 text-positive q-mt-xs">
              {{ statistika.dovrseniZadaci }} / {{ statistika.ukupnoZadataka }}
            </div>
            <div class="text-caption text-grey-7 q-mt-xs">
              {{ $t('pocetna.kpi.dovrseniOdSvih') }}
            </div>
          </div>
        </div>

        <div v-if="prijavljen" class="col-12 col-sm-6 col-md-3">
          <div
            class="kpi-kartica"
            :style="{ borderLeftColor: statistika.kasniZadaci > 0 ? '#c62828' : '#0288d1' }"
          >
            <div class="text-caption text-grey-7">{{ $t('pocetna.kpi.rokovi') }}</div>
            <div
              class="text-h4 q-mt-xs"
              :class="statistika.kasniZadaci > 0 ? 'text-negative' : 'text-info'"
            >
              {{ statistika.kasniZadaci }}
            </div>
            <div class="text-caption text-grey-7 q-mt-xs">
              {{ $t('pocetna.kpi.kasni') }} ·
              {{ $t('pocetna.kpi.uskoro', { n: statistika.uskoroZadaci }) }}
            </div>
          </div>
        </div>
      </div>

      <div v-else-if="ucitavanje" class="row justify-center q-py-lg">
        <q-spinner color="primary" size="32px" />
      </div>
    </div>
  </q-page>
</template>

<script setup>
import { ref, onMounted, watch } from 'vue'
import { api } from '@/boot/axios'
import { prijavljen, jeAdmin } from '@/stores/auth'
import { formatEuro } from '@/utils/format'

const statistika = ref(null)
const ucitavanje = ref(false)

async function ucitajStatistiku() {
  ucitavanje.value = true
  try {
    const odgovor = await api.get('/projekt/statistika')
    statistika.value = odgovor.data
  } catch {
    statistika.value = null
  } finally {
    ucitavanje.value = false
  }
}

onMounted(ucitajStatistiku)
watch(prijavljen, ucitajStatistiku)
</script>
