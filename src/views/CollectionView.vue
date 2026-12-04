<script setup lang="ts">
import { computed, onMounted } from 'vue'
import { useApp } from '@/store/app'
import { computeBadges } from '@/lib/badges'
import { computeCoverage } from '@/lib/stats'
import { labelOf } from '@/lib/dict'
import BadgeItem from '@/components/BadgeItem.vue'
import { FAMILY_LABEL } from '@/data/types'

const { dict, records, init } = useApp()

onMounted(() => {
  void init()
})

const coverage = computed(() => computeCoverage(records.value, dict.value))
const badges = computed(() => computeBadges(records.value, dict.value))

const allAromas = computed(() => {
  const set = new Set<string>()
  for (const entry of dict.value.entries) {
    if (entry.aromaType && entry.aromaType.endsWith('香型')) set.add(entry.aromaType)
  }
  return [...set]
})

function evidenceOf(ids: string[]): Array<{ id: string; label: string }> {
  return ids
    .map((id) => {
      const record = records.value.find((r) => r.id === id)
      if (!record) return null
      return { id, label: `${record.date} ${record.kind === 'water' ? '白开水' : labelOf(record, dict.value)}` }
    })
    .filter((x): x is { id: string; label: string } => !!x)
}
</script>

<template>
  <section class="collection">
    <section class="block card">
      <h2 class="title">产区</h2>
      <p class="muted">已喝 {{ coverage.cups }} 杯 · {{ coverage.days }} 天 · 走过 {{ coverage.counties.length }} 个县</p>
      <ul class="families">
        <li
          v-for="(label, key) in FAMILY_LABEL"
          :key="key"
          :class="{ lit: coverage.families.includes(key) }"
          data-family-chip
        >
          {{ label }}
        </li>
      </ul>
    </section>

    <section class="block card">
      <h2 class="title">香型</h2>
      <ul class="aromas">
        <li
          v-for="aroma in allAromas"
          :key="aroma"
          :data-aroma="coverage.aromas.includes(aroma) ? 'earned' : 'unearned'"
          :class="{ lit: coverage.aromas.includes(aroma) }"
        >
          {{ aroma.replace('型', '') }}
        </li>
      </ul>
    </section>

    <section class="block">
      <h2 class="title">徽章</h2>
      <div class="badges">
        <BadgeItem
          v-for="badge in badges"
          :key="badge.id"
          :badge="badge"
          :evidence="evidenceOf(badge.evidenceIds)"
        />
      </div>
    </section>
  </section>
</template>

<style scoped>
.collection {
  display: grid;
  gap: 12px;
}
.title {
  margin: 0 0 6px;
  font-size: 15px;
  font-weight: 600;
}
.families,
.aromas {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin: 8px 0 0;
  padding: 0;
  list-style: none;
}
.families li,
.aromas li {
  font-size: 12px;
  padding: 3px 9px;
  border-radius: 999px;
  border: 1px solid var(--line);
  color: var(--ink-faint);
}
.families li.lit,
.aromas li.lit {
  border-color: var(--accent);
  background: var(--accent-soft);
  color: var(--accent);
}
.badges {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 8px;
}
</style>
