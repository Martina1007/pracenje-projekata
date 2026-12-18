<template>
  <q-page padding>
    <div class="kartica">
      <h4 class="q-mt-none">{{ $t('oAplikaciji.naslov') }}</h4>
      <p>{{ $t('oAplikaciji.opis') }}</p>

      <h6 class="q-mb-sm">{{ $t('oAplikaciji.funkcionalnostiNaslov') }}</h6>
      <q-list bordered separator>
        <q-item v-for="kljuc in funkcionalnosti" :key="kljuc">
          <q-item-section avatar><q-icon name="check_circle" color="positive" /></q-item-section>
          <q-item-section>{{ $t('oAplikaciji.funkcionalnosti.' + kljuc) }}</q-item-section>
        </q-item>
      </q-list>
    </div>
  </q-page>
</template>

<script setup>
const funkcionalnosti = ['projekti', 'aktivnosti', 'zadaci', 'ispis']
</script>
