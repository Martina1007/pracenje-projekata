<template>
  <!-- Jedna stavka bočnog izbornika -->
  <q-item clickable :to="props.link" exact :inset-level="props.razina">
    <q-item-section v-if="props.icon" avatar>
      <q-icon :name="props.icon" />
    </q-item-section>

    <q-item-section>
      <q-item-label>{{ props.label }}</q-item-label>
      <q-item-label v-if="props.caption" caption>{{ props.caption }}</q-item-label>
    </q-item-section>
  </q-item>
</template>

<script setup>
const props = defineProps({
  label: { type: String, required: true },
  caption: { type: String, default: '' },
  link: { type: String, default: '' },
  icon: { type: String, default: 'chevron_right' },
  razina: { type: Number, default: 0 },
})
</script>
