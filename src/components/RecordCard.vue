<script setup lang="ts">
import { computed, ref } from 'vue'
import type { Dict, TeaRecord } from '@/data/types'
import { FAMILY_LABEL, ROAST_LABEL } from '@/data/types'
import { labelOf, resolveTea } from '@/lib/dict'

const props = defineProps<{ record: TeaRecord; dict: Dict }>()
const emit = defineEmits<{ edit: []; delete: []; claim: [] }>()

const armed = ref(false)

const entry = computed(() => (props.record.teaId ? resolveTea(props.dict, props.record.teaId) : null))
const label = computed(() => (props.record.kind === 'water' ? '白开水' : labelOf(props.record, props.dict)))
const place = computed(() => {
  if (!entry.value) return ''
  const { city, county } = entry.value.region
  return [FAMILY_LABEL[entry.value.family], city, county].filter(Boolean).join(' · ')
})
const roast = computed(() => {
  const level = props.record.roastLevel ?? entry.value?.roastLevel ?? null
  return level ? ROAST_LABEL[level] : ''
})
const aroma = computed(() => {
  const value = entry.value?.aromaType?.replace('型', '') ?? ''
  if (!value || value === '品种香' || value === label.value) return ''
  return value
})

function armDelete(): void {
  armed.value = true
}

function confirmDelete(): void {
  armed.value = false
  emit('delete')
}
</script>

<template>
  <article class="card record" data-record :data-kind="record.kind">
    <header class="head">
      <div>
        <h2 class="name" data-label>{{ label }}</h2>
        <p v-if="place" class="muted">{{ place }}</p>
      </div>
      <p v-if="armed" class="faint">删掉这条？</p>
    </header>

    <p v-if="aroma || roast" class="meta">
      <span v-if="roast">{{ roast }}</span>
      <span v-if="roast && aroma"> · </span>
      <span v-if="aroma">{{ aroma }}</span>
    </p>

    <ul v-if="record.flavorTags.length" class="tags">
      <li v-for="tag in record.flavorTags" :key="tag">{{ tag }}</li>
    </ul>

    <p v-if="record.note" class="note">{{ record.note }}</p>

    <footer class="actions">
      <button v-if="record.kind === 'water'" type="button" class="link" data-act="claim" @click="emit('claim')">
        这不是水
      </button>
      <button type="button" class="link" data-act="edit" @click="emit('edit')">改</button>
      <button v-if="!armed" type="button" class="link" data-act="delete" @click="armDelete">删</button>
      <button v-else type="button" class="link danger" data-act="delete-confirm" @click="confirmDelete">
        确认删除
      </button>
    </footer>
  </article>
</template>

<style scoped>
.record {
  display: grid;
  gap: 8px;
}
.head {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  gap: 8px;
}
.name {
  margin: 0;
  font-size: 17px;
  font-weight: 600;
}
.meta {
  margin: 0;
  font-size: 13px;
  color: var(--ink-soft);
}
.tags {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin: 0;
  padding: 0;
  list-style: none;
}
.tags li {
  font-size: 12px;
  padding: 2px 8px;
  border-radius: 999px;
  background: var(--accent-soft);
  color: var(--accent);
}
.note {
  margin: 0;
  font-size: 13px;
  color: var(--ink-soft);
}
.actions {
  display: flex;
  gap: 16px;
  justify-content: flex-end;
}
.link {
  min-height: 32px;
  font-size: 13px;
  color: var(--ink-faint);
}
.link.danger {
  color: var(--danger);
}
</style>
