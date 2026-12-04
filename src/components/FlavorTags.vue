<script setup lang="ts">
import { FLAVOR_TAGS } from '@/data/types'

const props = defineProps<{ modelValue: string[] }>()
const emit = defineEmits<{ 'update:modelValue': [value: string[]] }>()

function toggle(tag: string): void {
  const next = props.modelValue.includes(tag)
    ? props.modelValue.filter((t) => t !== tag)
    : [...props.modelValue, tag]
  emit('update:modelValue', next)
}
</script>

<template>
  <div class="flavors" role="group" aria-label="风味标签">
    <button
      v-for="tag in FLAVOR_TAGS"
      :key="tag"
      type="button"
      class="chip"
      :aria-pressed="modelValue.includes(tag)"
      :class="{ on: modelValue.includes(tag) }"
      @click="toggle(tag)"
    >
      {{ tag }}
    </button>
  </div>
</template>

<style scoped>
.flavors {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}
.chip {
  min-height: 34px;
  padding: 0 12px;
  border-radius: 999px;
  border: 1px solid var(--line);
  color: var(--ink-soft);
  font-size: 13px;
}
.chip.on {
  background: var(--accent-soft);
  border-color: var(--accent);
  color: var(--accent);
}
</style>
