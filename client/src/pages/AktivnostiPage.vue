<template>
  <q-page padding>
    <div class="kartica kartica-siroka">
      <div class="row items-center q-mb-md">
        <q-btn flat icon="arrow_back" :label="$t('katalog.natrag')" to="/projekti" />
        <q-space />
        <q-btn
          outline
          color="primary"
          icon="print"
          :label="$t('projekti.ispis')"
          :to="`/projekti/${route.params.id}/ispis`"
          no-caps
        />
      </div>

      <AktivnostBrowse
        :id-projekta="Number(route.params.id)"
        :naziv-projekta="String(route.query.naziv ?? '')"
      />
    </div>
  </q-page>
</template>

<script setup>
import { useRoute } from 'vue-router'
import AktivnostBrowse from '@/components/aktivnost/AktivnostBrowse.vue'

const route = useRoute()
</script>
