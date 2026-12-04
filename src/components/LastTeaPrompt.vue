<script setup lang="ts">
defineProps<{ label: string; subline: string }>()
const emit = defineEmits<{ confirm: []; change: [] }>()
</script>

<template>
  <section class="prompt card" data-last-prompt>
    <p class="kicker">还是</p>
    <h2 class="name">{{ label }}</h2>
    <p v-if="subline" class="muted">{{ subline }}</p>
    <div class="actions">
      <button type="button" class="primary" data-act="confirm-last" @click="emit('confirm')">
        是，就它
      </button>
      <button type="button" class="ghost" data-act="change" @click="emit('change')">换一款</button>
    </div>
  </section>
</template>

<style scoped>
.prompt {
  display: grid;
  gap: 6px;
}
.kicker {
  margin: 0;
  font-size: 12px;
  color: var(--ink-faint);
}
.name {
  margin: 0;
  font-size: 20px;
  font-weight: 600;
}
.actions {
  display: grid;
  grid-template-columns: 1.4fr 1fr;
  gap: 10px;
  margin-top: 8px;
}
</style>
