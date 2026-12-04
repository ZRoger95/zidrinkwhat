<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import type { RoastLevel, TeaEntry, TeaRecord } from '@/data/types'
import { FAMILY_LABEL, ROAST_LABEL } from '@/data/types'
import { useApp } from '@/store/app'
import { deleteRecord, putRecord } from '@/db/records'
import { labelOf } from '@/lib/dict'
import { formatDate, shiftDate, todayISO } from '@/lib/date'
import RecordCard from '@/components/RecordCard.vue'
import LastTeaPrompt from '@/components/LastTeaPrompt.vue'
import TeaPicker from '@/components/TeaPicker.vue'
import TeaConfirmSheet from '@/components/TeaConfirmSheet.vue'

const props = defineProps<{ date?: string }>()
const current = ref(props.date ?? todayISO())
const { dict, records, init, refresh } = useApp()

const pickerOpen = ref(false)
const sheetOpen = ref(false)
const pendingEntry = ref<TeaEntry | null>(null)
const claimTarget = ref<TeaRecord | null>(null)

onMounted(() => {
  void init()
})

watch(
  () => props.date,
  (value) => {
    if (value) current.value = value
  }
)

const dayRecords = computed(() =>
  records.value.filter((record) => record.date === current.value)
)
const lastTea = computed(() => records.value.find((record) => record.kind === 'tea'))

const lastSubline = computed(() => {
  const last = lastTea.value
  if (!last?.teaId) return ''
  const entry = dict.value.entries.find((e) => e.id === last.teaId)
  if (!entry) return labelOf(last, dict.value)
  const place = [FAMILY_LABEL[entry.family], entry.region.county].filter(Boolean).join(' · ')
  const roast = last.roastLevel ? ROAST_LABEL[last.roastLevel] : ''
  return [place, roast].filter(Boolean).join(' · ')
})

function newId(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`
}

async function confirmLast(): Promise<void> {
  const last = lastTea.value
  if (!last) return
  await putRecord({
    id: newId(),
    kind: 'tea',
    date: current.value,
    createdAt: Date.now(),
    teaId: last.teaId,
    labelSnapshot: last.labelSnapshot,
    roastLevel: last.roastLevel,
    mountain: last.mountain,
    flavorTags: [],
    dictVersion: dict.value.version
  })
  await refresh()
}

function openPicker(): void {
  claimTarget.value = null
  pickerOpen.value = true
}

function startClaim(record: TeaRecord): void {
  claimTarget.value = record
  pickerOpen.value = true
}

async function claim(record: TeaRecord, entry: TeaEntry): Promise<void> {
  await putRecord({
    ...record,
    kind: 'tea',
    teaId: entry.id,
    labelSnapshot: entry.name,
    dictVersion: dict.value.version
  })
  claimTarget.value = null
  pickerOpen.value = false
  await refresh()
}

function onSelect(entry: TeaEntry): void {
  if (claimTarget.value) {
    void claim(claimTarget.value, entry)
    return
  }
  pendingEntry.value = entry
  pickerOpen.value = false
  sheetOpen.value = true
}

async function onWater(): Promise<void> {
  await putRecord({
    id: newId(),
    kind: 'water',
    date: current.value,
    createdAt: Date.now(),
    flavorTags: [],
    dictVersion: dict.value.version
  })
  pickerOpen.value = false
  await refresh()
}

async function save(payload: {
  roastLevel: RoastLevel | null
  mountain: string
  flavorTags: string[]
  note: string
}): Promise<void> {
  const entry = pendingEntry.value
  if (!entry) return
  await putRecord({
    id: newId(),
    kind: 'tea',
    date: current.value,
    createdAt: Date.now(),
    teaId: entry.id,
    labelSnapshot: entry.name,
    roastLevel: payload.roastLevel ?? undefined,
    mountain: payload.mountain || undefined,
    flavorTags: payload.flavorTags,
    note: payload.note || undefined,
    dictVersion: dict.value.version
  })
  pendingEntry.value = null
  await refresh()
}

async function remove(id: string): Promise<void> {
  await deleteRecord(id)
  await refresh()
}
</script>

<template>
  <section class="today">
    <header class="daybar">
      <button type="button" aria-label="前一天" data-act="prev-day" @click="current = shiftDate(current, -1)">
        ‹
      </button>
      <div class="day">
        <strong>{{ formatDate(current) }}</strong>
        <span v-if="current === todayISO()" class="faint">今天</span>
      </div>
      <button type="button" aria-label="后一天" data-act="next-day" @click="current = shiftDate(current, 1)">
        ›
      </button>
    </header>

    <LastTeaPrompt
      v-if="dayRecords.length === 0 && lastTea"
      :label="labelOf(lastTea, dict)"
      :subline="lastSubline"
      @confirm="confirmLast"
      @change="openPicker"
    />

    <div v-if="dayRecords.length" class="list">
      <RecordCard
        v-for="record in dayRecords"
        :key="record.id"
        :record="record"
        :dict="dict"
        @delete="remove(record.id)"
        @claim="startClaim(record)"
        @edit="startClaim(record)"
      />
    </div>

    <p v-if="!dayRecords.length && !lastTea" class="muted empty">
      还没有记录。记下今天喝的第一杯。
    </p>

    <button
      v-if="!pickerOpen"
      type="button"
      class="primary new-cup"
      data-act="new-cup"
      @click="openPicker"
    >
      ＋ 记一杯
    </button>

    <section v-if="pickerOpen" class="card">
      <TeaPicker :dict="dict" @select="onSelect" @water="onWater" />
      <button type="button" class="link" @click="pickerOpen = false">收起</button>
    </section>

    <TeaConfirmSheet v-if="sheetOpen" v-model:open="sheetOpen" :entry="pendingEntry" @save="save" />
  </section>
</template>

<style scoped>
.today {
  display: grid;
  gap: 12px;
}
.daybar {
  display: grid;
  grid-template-columns: 44px 1fr 44px;
  align-items: center;
  text-align: center;
}
.daybar button {
  font-size: 20px;
  color: var(--ink-soft);
}
.day {
  display: flex;
  gap: 8px;
  justify-content: center;
  align-items: baseline;
}
.list {
  display: grid;
  gap: 10px;
}
.empty {
  padding: 24px 4px;
}
.new-cup {
  margin-top: 4px;
}
.link {
  width: 100%;
  color: var(--ink-faint);
  font-size: 13px;
  margin-top: 8px;
}
</style>
