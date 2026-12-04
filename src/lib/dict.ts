import builtinJson from '@/data/dict.json'
import type { Dict, TeaEntry, TeaRecord } from '@/data/types'
import { getDb } from '@/db/idb'

const CACHE_KEY = 'current'

export function builtinDict(): Dict {
  const raw: unknown = builtinJson
  if (!isDict(raw)) {
    throw new Error('内置词典格式不合法')
  }
  return raw
}

function isDict(v: unknown): v is Dict {
  return !!v && typeof v === 'object' && Array.isArray((v as Dict).entries) && typeof (v as Dict).version === 'number'
}

async function fetchRemoteDict(): Promise<Dict | null> {
  const res = await fetch('/dict.json', { cache: 'no-cache' })
  if (!res.ok) {
    return null
  }
  const data = await res.json()
  return isDict(data) ? data : null
}

async function readCachedDict(): Promise<Dict | null> {
  const db = await getDb()
  const cached = await db.get('dict', CACHE_KEY)
  return isDict(cached) ? cached : null
}

async function writeCachedDict(dict: Dict): Promise<void> {
  const db = await getDb()
  await db.put('dict', dict, CACHE_KEY)
}

export interface DictDeps {
  fetchRemote?: () => Promise<Dict | null>
  readCache?: () => Promise<Dict | null>
  writeCache?: (_dict: Dict) => Promise<void>
}

async function safe<T>(fn: () => Promise<T>, fallback: T): Promise<T> {
  try {
    return await fn()
  } catch {
    return fallback
  }
}

/**
 * 缓存 → 远端 → 内置，逐级兜底。
 * 远端版本比缓存新才覆盖，否则不下载第二份。
 */
export async function loadDict(deps: DictDeps = {}): Promise<Dict> {
  const fetchRemote = deps.fetchRemote ?? fetchRemoteDict
  const readCache = deps.readCache ?? readCachedDict
  const writeCache = deps.writeCache ?? writeCachedDict

  const cached = await safe(readCache, null)
  const remote = await safe(fetchRemote, null)

  if (remote && (!cached || remote.version > cached.version)) {
    await safe(() => writeCache(remote), undefined)
    return remote
  }
  return cached ?? builtinDict()
}

/** 跟一跳 redirects；解析不到返回 null */
export function resolveTea(dict: Dict, teaId: string): TeaEntry | null {
  const direct = dict.entries.find((e) => e.id === teaId)
  if (direct) {
    return direct
  }
  const target = dict.redirects?.[teaId]
  if (target) {
    return dict.entries.find((e) => e.id === target) ?? null
  }
  return null
}

export function labelOf(record: Pick<TeaRecord, 'teaId' | 'labelSnapshot'>, dict: Dict): string {
  if (record.teaId) {
    const entry = resolveTea(dict, record.teaId)
    if (entry) {
      return entry.name
    }
  }
  return record.labelSnapshot ?? '未知茶'
}
