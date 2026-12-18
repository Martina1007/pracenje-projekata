<template>
  <q-page padding>
    <div class="kartica">
      <ProjektIspis :id-projekta="route.params.id" />
    </div>
  </q-page>
</template>

<script setup>
import { useRoute } from 'vue-router'
import ProjektIspis from '@/components/projekt/ProjektIspis.vue'

const route = useRoute()
</script>
