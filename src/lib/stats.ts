import type { Dict, TeaRecord } from '@/data/types'
import { resolveTea } from '@/lib/dict'
import { todayISO } from '@/lib/date'

export interface Coverage {
  cups: number
  days: number
  families: string[]
  counties: string[]
  aromas: string[]
}

/** 香型只认以「香型」结尾的标准名，「品种香」这类不是可集齐的香型 */
function isNamedAroma(aromaType: string | null): aromaType is string {
  return !!aromaType && aromaType.endsWith('香型')
}

export function computeCoverage(records: TeaRecord[], dict: Dict): Coverage {
  const families = new Set<string>()
  const counties = new Set<string>()
  const aromas = new Set<string>()

  for (const record of records) {
    if (record.kind !== 'tea' || !record.teaId) {
      continue
    }
    const entry = resolveTea(dict, record.teaId)
    if (!entry) {
      continue
    }
    families.add(entry.family)
    if (entry.region.county) {
      counties.add(entry.region.county)
    }
    if (isNamedAroma(entry.aromaType)) {
      aromas.add(entry.aromaType)
    }
  }

  return {
    cups: records.length,
    days: new Set(records.map((r) => r.date)).size,
    families: [...families],
    counties: [...counties],
    aromas: [...aromas],
  }
}

/** 以 today 为终点往前数连续有记录的天数 */
export function computeStreak(records: TeaRecord[], today: string = todayISO()): number {
  const dates = new Set(records.map((r) => r.date))
  if (!dates.has(today)) {
    return 0
  }

  let streak = 0
  const [y, m, d] = today.split('-').map(Number)
  const cursor = new Date(y, m - 1, d)
  while (dates.has(todayISO(cursor))) {
    streak++
    cursor.setDate(cursor.getDate() - 1)
  }
  return streak
}
