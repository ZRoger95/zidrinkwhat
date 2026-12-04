<script setup lang="ts">
import { computed, ref } from 'vue'
import type { Dict, FamilyId, TeaEntry } from '@/data/types'
import { FAMILY_LABEL } from '@/data/types'
import { buildIndex, search } from '@/lib/search'

const props = defineProps<{ dict: Dict }>()
const emit = defineEmits<{ select: [entry: TeaEntry]; water: [] }>()

const family = ref<FamilyId | null>(null)
const expanded = ref<string | null>(null)
const query = ref('')

const families = computed(() =>
  props.dict.entries.filter((entry) => entry.parentId === null)
)

const index = computed(() => buildIndex(props.dict.entries))
const hits = computed(() => (query.value.trim() ? search(index.value, query.value, 12) : []))

const rows = computed(() =>
  family.value
    ? props.dict.entries.filter((entry) => entry.family === family.value && entry.parentId)
    : []
)

const roots = computed(() => rows.value.filter((entry) => {
  const parent = props.dict.entries.find((e) => e.id === entry.parentId)
  return !parent || parent.parentId === null
}))

function childrenOf(id: string): TeaEntry[] {
  return props.dict.entries.filter((entry) => entry.parentId === id)
}

function aromaGroup(entry: TeaEntry): string {
  const type = entry.aromaType ?? ''
  if (/果/.test(type)) return '果香'
  if (/蜜/.test(type)) return '蜜香'
  if (/(兰|桂|栀|芝|玉|柚|茉莉|夜来)/.test(type)) return '花香'
  return '其他'
}

const grouped = computed(() => {
  const order = ['花香', '果香', '蜜香', '其他']
  const buckets = new Map<string, TeaEntry[]>()
  for (const entry of roots.value) {
    const key = family.value === 'dancong' ? aromaGroup(entry) : '全部'
    if (!buckets.has(key)) buckets.set(key, [])
    buckets.get(key)!.push(entry)
  }
  return [...buckets.entries()].sort(
    (a, b) => (order.indexOf(a[0]) + 99) % 99 - ((order.indexOf(b[0]) + 99) % 99)
  )
})

function secondLine(entry: TeaEntry): string {
  const aroma = entry.aromaType && entry.aromaType !== '品种香' ? entry.aromaType.replace('型', '') : ''
  const alias = entry.aliases.find((a) => a !== entry.name) ?? ''
  if (aroma && aroma !== entry.name) return aroma
  if (alias) return alias
  return entry.region.city.replace(/市$/, '')
}

function choose(entry: TeaEntry): void {
  if (childrenOf(entry.id).length > 0) {
    expanded.value = expanded.value === entry.id ? null : entry.id
    return
  }
  emit('select', entry)
}
</script>

<template>
  <section class="picker">
    <input
      v-model="query"
      data-search
      class="search"
      type="search"
      placeholder="搜茶名，比如 鸭屎香"
      aria-label="搜索茶名"
    />

    <div v-if="query.trim()" class="hits">
      <button
        v-for="hit in hits"
        :key="hit.id"
        type="button"
        class="hit"
        :data-hit="hit.id"
        @click="emit('select', hit)"
      >
        <span>{{ hit.name }}</span>
        <span class="faint">{{ FAMILY_LABEL[hit.family] }}</span>
      </button>
      <p v-if="hits.length === 0" class="muted">没有这款。可以记成白开水。</p>
    </div>

    <div v-else class="cols">
      <div class="col-left" role="tablist" aria-label="产区">
        <button
          v-for="node in families"
          :key="node.id"
          type="button"
          role="tab"
          :data-family="node.family"
          :aria-selected="family === node.family"
          @click="family = node.family"
        >
          {{ FAMILY_LABEL[node.family] }}
        </button>
      </div>

      <div class="col-right">
        <template v-if="family">
          <template v-for="[label, items] in grouped" :key="label">
            <p v-if="label !== '全部'" class="group" data-group-label>{{ label }}</p>
            <button
              v-for="entry in items"
              :key="entry.id"
              type="button"
              class="entry"
              :data-entry="entry.id"
              @click="choose(entry)"
            >
              <span class="entry-name">{{ entry.name }}</span>
              <span class="entry-sub">{{ secondLine(entry) }}</span>
            </button>
            <template v-for="entry in items" :key="`${entry.id}-children`">
              <button
                v-for="child in expanded === entry.id ? childrenOf(entry.id) : []"
                :key="child.id"
                type="button"
                class="entry child"
                :data-entry="child.id"
                @click="emit('select', child)"
              >
                <span class="entry-name">{{ child.name }}</span>
                <span class="entry-sub">{{ secondLine(child) }}</span>
              </button>
            </template>
          </template>
          <div class="water-row">
            <button type="button" class="water" data-act="water" @click="emit('water')">
              没找到？记一杯白开水
            </button>
          </div>
        </template>
        <p v-else class="muted">先在左边选一个产区</p>
      </div>
    </div>
  </section>
</template>

<style scoped>
.picker {
  display: grid;
  gap: 10px;
}
.search {
  min-height: var(--tap);
  border: 1px solid var(--line);
  border-radius: 10px;
  padding: 0 12px;
  background: var(--paper-raised);
}
.cols {
  display: grid;
  grid-template-columns: 92px 1fr;
  gap: 8px;
  max-height: 60dvh;
  overflow: hidden;
}
.col-left {
  display: grid;
  align-content: start;
  gap: 4px;
  overflow-y: auto;
}
.col-left button {
  border-radius: 10px;
  color: var(--ink-soft);
  font-size: 13px;
  padding: 0 8px;
  text-align: left;
}
.col-left button[aria-selected='true'] {
  background: var(--accent-soft);
  color: var(--accent);
  font-weight: 600;
}
.col-right {
  overflow-y: auto;
  display: grid;
  align-content: start;
  gap: 6px;
  padding-right: 2px;
}
.entry {
  display: grid;
  gap: 2px;
  text-align: left;
  padding: 10px 12px;
  border: 1px solid var(--line);
  border-radius: 12px;
  background: var(--paper-raised);
}
.entry.child {
  margin-left: 16px;
}
.entry-name {
  font-size: 15px;
}
.entry-sub {
  font-size: 12px;
  color: var(--ink-soft);
}
.group {
  margin: 6px 0 0;
  font-size: 12px;
  color: var(--ink-faint);
}
.water-row {
  padding-bottom: 2px;
}
.water {
  width: 100%;
  font-size: 12px;
  color: var(--ink-faint);
  text-align: left;
  text-decoration: underline;
  min-height: 32px;
}
.hits {
  display: grid;
  gap: 6px;
}
.hit {
  display: flex;
  justify-content: space-between;
  padding: 10px 12px;
  border: 1px solid var(--line);
  border-radius: 12px;
  background: var(--paper-raised);
}
</style>
