<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useApp } from '@/store/app'
import { buildExport, parseImport } from '@/lib/exportImport'
import { importRecords } from '@/db/records'
import { computeCoverage } from '@/lib/stats'

const { dict, records, init, refresh } = useApp()
const message = ref('')
const coverage = computed(() => computeCoverage(records.value, dict.value))

onMounted(() => {
  void init()
})

function download(): void {
  const payload = buildExport(records.value, dict.value.version)
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = `zidrinkwhat-${new Date().toISOString().slice(0, 10)}.json`
  link.click()
  URL.revokeObjectURL(url)
  message.value = `已导出 ${records.value.length} 条`
}

async function onFile(event: Event): Promise<void> {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  if (!file) return
  const parsed = parseImport(await file.text())
  if (!parsed.ok) {
    message.value = parsed.reason
    input.value = ''
    return
  }
  const { added, updated } = await importRecords(parsed.payload)
  message.value = `新增 ${added} 条 / 更新 ${updated} 条`
  input.value = ''
  await refresh()
}
</script>

<template>
  <section class="settings">
    <section class="card block">
      <h2 class="title">数据</h2>
      <p class="muted">共 {{ coverage.cups }} 杯 · {{ coverage.days }} 天</p>
      <button type="button" class="primary" data-act="export" @click="download">导出 JSON</button>
      <label class="ghost import">
        导入 JSON
        <input type="file" accept="application/json" data-import-input @change="onFile" />
      </label>
      <p v-if="message" class="faint" data-message>{{ message }}</p>
    </section>

    <section class="card block">
      <h2 class="title">词典</h2>
      <p class="muted">版本 {{ dict.version }} · 更新于 {{ dict.updatedAt }}</p>
      <p class="faint">词典随站点发布。发现没有的茶，先在词典里补，再重新部署。</p>
    </section>
  </section>
</template>

<style scoped>
.settings {
  display: grid;
  gap: 12px;
}
.block {
  display: grid;
  gap: 10px;
}
.title {
  margin: 0;
  font-size: 15px;
  font-weight: 600;
}
.import {
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: var(--tap);
}
.import input {
  display: none;
}
</style>
