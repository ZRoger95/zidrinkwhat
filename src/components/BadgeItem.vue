<script setup lang="ts">
import { ref } from 'vue'
import type { Badge } from '@/lib/badges'

const props = defineProps<{ badge: Badge; evidence: Array<{ id: string; label: string }> }>()
const open = ref(false)

const remaining = () => Math.max(props.badge.progress.need - props.badge.progress.have, 0)
</script>

<template>
  <article class="badge" :class="{ earned: badge.earned }" data-badge>
    <button type="button" class="badge-head" data-act="expand" @click="open = !open">
      <span class="badge-name">{{ badge.name }}</span>
      <span class="faint">
        {{ badge.earned ? '已拿到' : `再喝 ${remaining()} 次` }}
      </span>
    </button>
    <p class="faint hint">{{ badge.hint }}</p>
    <ul v-if="open" class="evidence">
      <li v-for="item in evidence" :key="item.id" data-evidence>{{ item.label }}</li>
      <li v-if="!evidence.length" class="faint">还没有记录。</li>
    </ul>
  </article>
</template>

<style scoped>
.badge {
  border: 1px dashed var(--line);
  border-radius: var(--radius);
  padding: 12px;
  display: grid;
  gap: 4px;
}
.badge.earned {
  border-style: solid;
  border-color: var(--accent);
  background: var(--accent-soft);
}
.badge-head {
  display: flex;
  justify-content: space-between;
  min-height: 32px;
  align-items: baseline;
  gap: 8px;
}
.badge-name {
  font-weight: 600;
  font-size: 15px;
}
.hint {
  margin: 0;
}
.evidence {
  margin: 6px 0 0;
  padding-left: 16px;
  font-size: 12px;
  color: var(--ink-soft);
}
</style>
