<template>
  <!-- Dijalog za prikaz detalja EU projekta (dostupan i gostima za osnovni pregled) -->
  <q-dialog v-if="projekt" v-model="prikazi">
    <q-card class="dijalog dijalog-sirok">
      <q-card-section class="row items-start no-wrap q-gutter-x-md">
        <q-avatar v-if="projekt.imaLogo" rounded size="58px" class="logo-detalji">
          <img
            :src="`${adresaServera()}/api/projekt/${projekt.id}/logo?v=${encodeURIComponent(projekt.datumZadnjePromjene || '')}`"
            :alt="projekt.naziv"
          />
        </q-avatar>
        <div class="col">
          <div class="text-overline text-primary">{{ projekt.tip }}</div>
          <div class="text-h6">{{ projekt.naziv }}</div>
          <div v-if="projekt.sifra || projekt.voditelj" class="text-caption text-grey-7">
            <template v-if="projekt.sifra"
              >{{ $t('projekti.sifra') }}: {{ projekt.sifra }}</template
            >
            <template v-if="projekt.sifra && projekt.voditelj"> · </template>
            <template v-if="projekt.voditelj">
              {{ $t('projekti.voditelj') }}: {{ projekt.voditelj }}
            </template>
          </div>
        </div>
        <q-badge
          :color="bojaStatusaProjekta[projekt.status]"
          :label="$t('projekti.statusi.' + projekt.status)"
          class="q-ml-sm"
        />
      </q-card-section>

      <q-separator />

      <q-card-section class="q-gutter-y-md">
        <div class="row q-col-gutter-md">
          <div class="col-6 col-sm-4">
            <div class="text-caption text-grey-7">{{ $t('projekti.datumPocetka') }}</div>
            <div class="text-weight-medium">{{ formatDatum(projekt.datumPocetka) }}</div>
          </div>
          <div class="col-6 col-sm-4">
            <div class="text-caption text-grey-7">{{ $t('projekti.rokZavrsetka') }}</div>
            <div class="text-weight-medium">{{ formatDatum(projekt.rokZavrsetka) }}</div>
          </div>
          <div class="col-6 col-sm-4">
            <div class="text-caption text-grey-7">{{ $t('projekti.sufinanciranje') }}</div>
            <div class="text-weight-medium">{{ projekt.stopaSufinanciranja }}%</div>
          </div>
          <div class="col-6 col-sm-4">
            <div class="text-caption text-grey-7">{{ $t('projekti.budzet') }}</div>
            <div class="text-weight-bold text-primary">{{ formatEuro(projekt.ukupniBudzet) }}</div>
          </div>
          <div v-if="prijavljen" class="col-6 col-sm-4">
            <div class="text-caption text-grey-7">{{ $t('aktivnosti.utroseno') }}</div>
            <div class="text-weight-medium">{{ formatEuro(projekt.ukupnoUtroseno) }}</div>
          </div>
          <div class="col-6 col-sm-4">
            <div class="text-caption text-grey-7">{{ $t('aktivnosti.naslovKratko') }}</div>
            <div class="text-weight-medium">{{ projekt.brojAktivnosti }}</div>
          </div>
        </div>

        <div v-if="projekt.opis">
          <div class="text-caption text-grey-7 q-mb-xs">{{ $t('projekti.opis') }}</div>
          <div>{{ projekt.opis }}</div>
        </div>

        <div v-if="projekt.oznake?.length">
          <div class="text-caption text-grey-7 q-mb-xs">{{ $t('projekti.oznake') }}</div>
          <div>
            <q-chip
              v-for="o in projekt.oznake"
              :key="o.id"
              :label="o.naziv"
              dense
              color="blue-1"
              text-color="primary"
            />
          </div>
        </div>

        <div v-if="projekt.partneri?.length">
          <div class="text-caption text-grey-7 q-mb-xs">{{ $t('projekti.partneri') }}</div>
          <q-list bordered separator dense>
            <q-item v-for="pa in projekt.partneri" :key="pa.id">
              <q-item-section avatar><q-icon name="handshake" color="secondary" /></q-item-section>
              <q-item-section>
                <q-item-label>{{ pa.naziv }}</q-item-label>
                <q-item-label v-if="pa.grad || pa.drzava" caption>
                  {{ [pa.grad, pa.drzava].filter(Boolean).join(', ') }}
                </q-item-label>
              </q-item-section>
            </q-item>
          </q-list>
        </div>
      </q-card-section>

      <q-card-actions align="right">
        <q-btn
          v-if="prijavljen"
          flat
          color="primary"
          icon="account_tree"
          :label="$t('aktivnosti.naslovKratko')"
          @click="idiNaAktivnosti"
        />
        <q-btn v-close-popup flat :label="$t('katalog.zatvori')" />
      </q-card-actions>
    </q-card>
  </q-dialog>
</template>

<script setup>
import { useRouter } from 'vue-router'
import { adresaServera } from '@/boot/axios'
import { prijavljen } from '@/stores/auth'
import { formatEuro, formatDatum, bojaStatusaProjekta } from '@/utils/format'

const router = useRouter()
const prikazi = defineModel({ type: Boolean, default: false })
const props = defineProps({
  projekt: { type: Object, default: null },
})

function idiNaAktivnosti() {
  prikazi.value = false
  router.push({
    path: `/projekti/${props.projekt.id}/aktivnosti`,
    query: { naziv: props.projekt.naziv },
  })
}
</script>

<style scoped>
.logo-detalji {
  border: 1px solid rgba(0, 0, 0, 0.12);
  background: #fff;
  flex-shrink: 0;
}

.logo-detalji img {
  object-fit: contain;
}
</style>
