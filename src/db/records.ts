import type { TeaRecord } from '@/data/types'
import { getDb } from '@/db/idb'

/**
 * IndexedDB 用结构化克隆，拿不到 Vue 的响应式 Proxy。
 * 写库前统一剥成纯对象，避免 DataCloneError。
 */
function plain<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T
}

export async function putRecord(record: TeaRecord): Promise<void> {
  const db = await getDb()
  await db.put('records', plain(record))
}

export async function getRecord(id: string): Promise<TeaRecord | null> {
  const db = await getDb()
  return (await db.get('records', id)) ?? null
}

export async function deleteRecord(id: string): Promise<void> {
  const db = await getDb()
  await db.delete('records', id)
}

/** 日期倒序；同一天按录入顺序（createdAt 升序） */
export async function listAll(): Promise<TeaRecord[]> {
  const db = await getDb()
  const all = ((await db.getAll('records')) as TeaRecord[]) ?? []
  return all.sort((a, b) => (a.date === b.date ? a.createdAt - b.createdAt : a.date < b.date ? 1 : -1))
}

export async function listByDate(date: string): Promise<TeaRecord[]> {
  const db = await getDb()
  const rows = ((await db.getAllFromIndex('records', 'date', date)) as TeaRecord[]) ?? []
  return rows.sort((a, b) => a.createdAt - b.createdAt)
}

function extractRecords(payload: unknown): TeaRecord[] {
  if (Array.isArray(payload)) {
    return payload as TeaRecord[]
  }
  if (payload && typeof payload === 'object' && Array.isArray((payload as { records?: unknown }).records)) {
    return (payload as { records: TeaRecord[] }).records
  }
  return []
}

/** 按 id 幂等合并：没有就新增，有但 createdAt 更新则覆盖 */
export async function importRecords(payload: unknown): Promise<{ added: number; updated: number }> {
  const incoming = extractRecords(payload)
  const db = await getDb()
  let added = 0
  let updated = 0

  for (const record of incoming) {
    if (!record?.id) {
      continue
    }
    const existing = (await db.get('records', record.id)) as TeaRecord | undefined
    if (!existing) {
      await db.put('records', plain(record))
      added++
    } else if ((record.createdAt ?? 0) > (existing.createdAt ?? 0)) {
      await db.put('records', plain(record))
      updated++
    }
  }
  return { added, updated }
}
