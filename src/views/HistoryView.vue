<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useApp } from '@/store/app'
import { labelOf, resolveTea } from '@/lib/dict'
import { formatMonth } from '@/lib/date'
import { aggregate, groupByMonth, type AggregateBy } from '@/lib/history'
import { FAMILY_LABEL } from '@/data/types'

const { dict, records, init } = useApp()
const mode = ref<'timeline' | AggregateBy>('timeline')

onMounted(() => {
  void init()
})

const groups = computed(() => groupByMonth(records.value))
const rows = computed(() =>
  mode.value === 'timeline' ? [] : aggregate(records.value, dict.value, mode.value)
)

function subline(recordId: string): string {
  const record = records.value.find((r) => r.id === recordId)
  if (!record) return ''
  if (record.kind === 'water') return '白开水'
  const entry = record.teaId ? resolveTea(dict.value, record.teaId) : null
  if (!entry) return ''
  return [FAMILY_LABEL[entry.family], entry.aromaType ?? ''].filter(Boolean).join(' · ')
}
</script>

<template>
  <section class="history">
    <header class="tabs" role="tablist">
      <button
        v-for="tab in [
          { key: 'timeline', label: '时间线' },
          { key: 'family', label: '按产区' },
          { key: 'cultivar', label: '按品种' },
          { key: 'aroma', label: '按香型' }
        ]"
        :key="tab.key"
        type="button"
        role="tab"
        :aria-selected="mode === tab.key"
        :data-view="tab.key"
        @click="mode = tab.key as typeof mode"
      >
        {{ tab.label }}
      </button>
    </header>

    <template v-if="mode === 'timeline'">
      <section v-for="group in groups" :key="group.key" class="month">
        <h2 class="month-label">{{ formatMonth(group.key) }}</h2>
        <article v-for="record in group.items" :key="record.id" class="card row">
          <div class="row-main">
            <p class="name">{{ record.kind === 'water' ? '白开水' : labelOf(record, dict) }}</p>
            <p class="faint">{{ subline(record.id) }}</p>
            <ul v-if="record.flavorTags.length" class="tags">
              <li v-for="tag in record.flavorTags" :key="tag">{{ tag }}</li>
            </ul>
          </div>
          <p class="date">{{ record.date.slice(5) }}</p>
        </article>
      </section>
      <p v-if="!groups.length" class="muted">还没有记录。</p>
    </template>

    <template v-else>
      <article v-for="row in rows" :key="row.key" class="card row">
        <p class="name">{{ row.label }}</p>
        <p class="faint">{{ row.count }} 杯</p>
      </article>
      <p v-if="!rows.length" class="muted">这一类还没有记录。</p>
    </template>
  </section>
</template>

<style scoped>
.history {
  display: grid;
  gap: 12px;
}
.tabs {
  display: flex;
  gap: 6px;
  overflow-x: auto;
}
.tabs button {
  padding: 0 12px;
  border-radius: 999px;
  border: 1px solid var(--line);
  color: var(--ink-soft);
  font-size: 13px;
  white-space: nowrap;
}
.tabs button[aria-selected='true'] {
  background: var(--accent-soft);
  border-color: var(--accent);
  color: var(--accent);
}
.month {
  display: grid;
  gap: 8px;
}
.month-label {
  margin: 6px 0 0;
  font-size: 13px;
  color: var(--ink-faint);
  font-weight: 500;
}
.row {
  display: flex;
  justify-content: space-between;
  gap: 12px;
  align-items: flex-start;
}
.row-main {
  display: grid;
  gap: 4px;
}
.name {
  margin: 0;
  font-size: 16px;
}
.date {
  margin: 0;
  font-size: 12px;
  color: var(--ink-faint);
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
</style>
