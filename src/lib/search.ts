import type { TeaEntry } from '@/data/types'
import { FAMILY_LABEL } from '@/data/types'

export interface SearchItem {
  id: string
  haystack: string
  entry: TeaEntry
}

function normalize(text: string): string {
  return text.toLowerCase().replace(/\s+/g, '')
}

export function buildIndex(entries: TeaEntry[]): SearchItem[] {
  return entries.map((entry) => ({
    id: entry.id,
    haystack: normalize(
      [
        entry.name,
        ...entry.aliases,
        FAMILY_LABEL[entry.family],
        entry.region.province,
        entry.region.city,
        entry.region.county,
      ].join(' '),
    ),
    entry,
  }))
}

export function search(index: SearchItem[], query: string, limit = 20): TeaEntry[] {
  const q = normalize(query)
  if (!q) {
    return []
  }

  const hits = index.filter((item) => item.haystack.includes(q))
  hits.sort((a, b) => {
    const an = normalize(a.entry.name)
    const bn = normalize(b.entry.name)
    const aExact = an === q ? 0 : an.includes(q) ? 1 : 2
    const bExact = bn === q ? 0 : bn.includes(q) ? 1 : 2
    if (aExact !== bExact) {
      return aExact - bExact
    }
    return a.haystack.length - b.haystack.length
  })
  return hits.slice(0, limit).map((h) => h.entry)
}
