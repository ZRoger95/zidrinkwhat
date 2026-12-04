import type { Dict, TeaRecord } from '@/data/types'
import { resolveTea } from '@/lib/dict'
import { computeCoverage, computeStreak } from '@/lib/stats'
import { todayISO } from '@/lib/date'

export interface Badge {
  id: string
  name: string
  hint: string
  earned: boolean
  progress: { have: number; need: number }
  evidenceIds: string[]
}

function teaRecords(records: TeaRecord[], dict: Dict) {
  return records
    .filter((r) => r.kind === 'tea' && r.teaId && resolveTea(dict, r.teaId))
    .map((r) => ({ record: r, entry: resolveTea(dict, r.teaId!)! }))
}

export function computeBadges(records: TeaRecord[], dict: Dict, today: string = todayISO()): Badge[] {
  const coverage = computeCoverage(records, dict)
  const streak = computeStreak(records, today)
  const teas = teaRecords(records, dict)
  const waters = records.filter((r) => r.kind === 'water')

  const badges: Badge[] = [
    {
      id: 'first-cup',
      name: '第一杯',
      hint: '记下第一杯茶',
      earned: teas.length >= 1,
      progress: { have: Math.min(teas.length, 1), need: 1 },
      evidenceIds: teas.slice(0, 1).map((t) => t.record.id),
    },
    {
      id: 'four-mountains',
      name: '四山',
      hint: '四大产区各喝一杯',
      earned: coverage.families.length >= 4,
      progress: { have: coverage.families.length, need: 4 },
      evidenceIds: teas
        .filter((t, i, arr) => arr.findIndex((x) => x.entry.family === t.entry.family) === i)
        .map((t) => t.record.id),
    },
    {
      id: 'ten-aromas',
      name: '香谱',
      hint: '喝到十种香型',
      earned: coverage.aromas.length >= 10,
      progress: { have: coverage.aromas.length, need: 10 },
      evidenceIds: teas
        .filter((t, i, arr) => arr.findIndex((x) => x.entry.aromaType === t.entry.aromaType) === i)
        .filter((t) => !!t.entry.aromaType && t.entry.aromaType.endsWith('香型'))
        .map((t) => t.record.id),
    },
    {
      id: 'seven-days',
      name: '七日',
      hint: '连续七天有记录',
      earned: streak >= 7,
      progress: { have: Math.min(streak, 7), need: 7 },
      evidenceIds: records.slice(0, 7).map((r) => r.id),
    },
    {
      id: 'water-first',
      name: '白开水',
      hint: '第一次记白开水',
      earned: waters.length >= 1,
      progress: { have: Math.min(waters.length, 1), need: 1 },
      evidenceIds: waters.slice(0, 1).map((r) => r.id),
    },
  ]

  return badges
}
