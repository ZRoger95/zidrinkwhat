import type { Dict, TeaRecord } from '@/data/types'
import { resolveTea } from '@/lib/dict'
import { monthKey } from '@/lib/date'

export interface MonthGroup {
  key: string
  items: TeaRecord[]
}

export function groupByMonth(records: TeaRecord[]): MonthGroup[] {
  const buckets = new Map<string, TeaRecord[]>()
  const sorted = [...records].sort((a, b) =>
    a.date === b.date ? a.createdAt - b.createdAt : a.date < b.date ? 1 : -1
  )
  for (const record of sorted) {
    const key = monthKey(record.date)
    if (!buckets.has(key)) buckets.set(key, [])
    buckets.get(key)!.push(record)
  }
  return [...buckets.entries()]
    .sort((a, b) => (a[0] < b[0] ? 1 : -1))
    .map(([key, items]) => ({ key, items }))
}

export type AggregateBy = 'family' | 'cultivar' | 'aroma'

export interface AggregateRow {
  key: string
  label: string
  count: number
}

export function aggregate(records: TeaRecord[], dict: Dict, by: AggregateBy): AggregateRow[] {
  const counts = new Map<string, { label: string; count: number }>()

  for (const record of records) {
    if (record.kind !== 'tea' || !record.teaId) continue
    const entry = resolveTea(dict, record.teaId)
    if (!entry) continue
    const label =
      by === 'family'
        ? entry.family
        : by === 'aroma'
          ? (entry.aromaType ?? '未标注')
          : entry.name
    const current = counts.get(label) ?? { label, count: 0 }
    current.count++
    counts.set(label, current)
  }

  return [...counts.entries()]
    .map(([key, value]) => ({ key, label: value.label, count: value.count }))
    .sort((a, b) => b.count - a.count)
}
