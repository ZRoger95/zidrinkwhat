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
import './tea-confirm.css'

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
    <DrawerBackdrop class="tea-backdrop" />
    <DrawerContent v-if="entry" class="tea-sheet" data-sheet>
      <DrawerTitle class="tea-title">{{ entry.name }}</DrawerTitle>
      <p class="muted">
        {{ FAMILY_LABEL[entry.family] }} · {{ entry.region.city }}{{ entry.region.county }}
      </p>

      <label class="tea-row">
        <span class="faint">焙火</span>
        <select v-model="roast" data-field="roast">
          <option :value="null">按词典</option>
          <option v-for="[value, label] in roastOptions" :key="value" :value="value">
            {{ label }}
          </option>
        </select>
      </label>

      <label class="tea-row">
        <span class="faint">山场（选填）</span>
        <input v-model="mountain" data-field="mountain" :placeholder="entry.mountain[0] ?? ''" />
      </label>

      <div class="tea-optional">
        <p class="faint">风味（选填）</p>
        <FlavorTags v-model="tags" />
      </div>

      <label class="tea-row">
        <span class="faint">一句话（选填）</span>
        <input v-model="note" data-field="note" maxlength="100" />
      </label>

      <div class="tea-actions">
        <DrawerClose class="ghost" data-act="cancel">先不记</DrawerClose>
        <button type="button" class="primary" data-act="save" @click="submit">记下</button>
      </div>
    </DrawerContent>
  </Drawer>
</template>

