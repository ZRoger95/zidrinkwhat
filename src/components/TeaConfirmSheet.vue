<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import {
  Drawer,
  DrawerBackdrop,
  DrawerClose,
  DrawerContent,
  DrawerTitle
} from '@ui-sdk/vue/drawer'
import type { RoastLevel, TeaEntry } from '@/data/types'
import { FAMILY_LABEL, ROAST_LABEL } from '@/data/types'
import FlavorTags from '@/components/FlavorTags.vue'

const props = defineProps<{ open: boolean; entry: TeaEntry | null }>()
const emit = defineEmits<{
  'update:open': [value: boolean]
  save: [payload: { roastLevel: RoastLevel | null; mountain: string; flavorTags: string[]; note: string }]
}>()

const roast = ref<RoastLevel | null>(null)
const mountain = ref('')
const tags = ref<string[]>([])
const note = ref('')

const open = computed({
  get: () => props.open,
  set: (value: boolean) => emit('update:open', value)
})

watch(
  () => props.entry,
  (entry) => {
    roast.value = entry?.roastLevel ?? null
    mountain.value = ''
    tags.value = []
    note.value = ''
  },
  { immediate: true }
)

const roastOptions = Object.entries(ROAST_LABEL) as [RoastLevel, string][]

function submit(): void {
  emit('save', {
    roastLevel: roast.value,
    mountain: mountain.value.trim(),
    flavorTags: tags.value,
    note: note.value.trim()
  })
  open.value = false
}
</script>

<template>
  <Drawer v-model:open="open">
    <DrawerBackdrop class="backdrop" />
    <DrawerContent v-if="entry" class="sheet" data-sheet>
      <DrawerTitle class="title">{{ entry.name }}</DrawerTitle>
      <p class="muted">
        {{ FAMILY_LABEL[entry.family] }} · {{ entry.region.city }}{{ entry.region.county }}
      </p>

      <label class="row">
        <span class="faint">焙火</span>
        <select v-model="roast" data-field="roast">
          <option :value="null">按词典</option>
          <option v-for="[value, label] in roastOptions" :key="value" :value="value">
            {{ label }}
          </option>
        </select>
      </label>

      <label class="row">
        <span class="faint">山场（选填）</span>
        <input v-model="mountain" data-field="mountain" :placeholder="entry.mountain[0] ?? ''" />
      </label>

      <div class="optional">
        <p class="faint">风味（选填）</p>
        <FlavorTags v-model="tags" />
      </div>

      <label class="row">
        <span class="faint">一句话（选填）</span>
        <input v-model="note" data-field="note" maxlength="100" />
      </label>

      <div class="actions">
        <DrawerClose class="ghost" data-act="cancel">先不记</DrawerClose>
        <button type="button" class="primary" data-act="save" @click="submit">记下</button>
      </div>
    </DrawerContent>
  </Drawer>
</template>

<style scoped>
.backdrop {
  background: rgb(44 37 33 / 32%);
}
.sheet {
  background: var(--paper);
  border-radius: 20px 20px 0 0;
  padding: 20px 16px calc(20px + env(safe-area-inset-bottom));
  display: grid;
  gap: 14px;
}
.title {
  font-size: 19px;
  font-weight: 600;
  margin: 0;
}
.row {
  display: grid;
  gap: 6px;
}
.row input,
.row select {
  min-height: var(--tap);
  border: 1px solid var(--line);
  border-radius: 10px;
  padding: 0 12px;
  background: var(--paper-raised);
  width: 100%;
}
.optional {
  border-top: 1px dashed var(--line);
  padding-top: 12px;
  display: grid;
  gap: 8px;
}
.actions {
  display: grid;
  grid-template-columns: 1fr 1.4fr;
  gap: 10px;
}
.actions .ghost,
.actions .primary {
  min-height: var(--tap);
}
</style>
