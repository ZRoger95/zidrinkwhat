import { flushPromises } from '@vue/test-utils'
import type { TeaRecord } from '@/data/types'
import { getDb } from '@/db/idb'

export async function clearAll(): Promise<void> {
  const db = await getDb()
  await db.clear('records')
  await db.clear('dict')
}

/**
 * fake-indexeddb 首次开库要走宏任务，单次 flushPromises 不够。
 * 这里给几轮事件循环，让 init() 里的词典与记录读取落定。
 */
export async function settle(rounds = 5): Promise<void> {
  for (let i = 0; i < rounds; i++) {
    await flushPromises()
    await new Promise((resolve) => setTimeout(resolve, 5))
  }
  await flushPromises()
}

let seq = 0

export function makeRecord(partial: Partial<TeaRecord> = {}): TeaRecord {
  seq += 1
  return {
    id: `r${seq}`,
    kind: 'tea',
    date: '2026-12-04',
    createdAt: seq,
    flavorTags: [],
    dictVersion: 1,
    ...partial,
  }
}
