import type { TeaRecord } from '@/data/types'

export interface ExportFile {
  formatVersion: 1
  exportedAt: string
  dictVersion: number
  records: TeaRecord[]
}

export type ImportResult =
  | { ok: true; payload: { records: TeaRecord[] } }
  | { ok: false; reason: string }

export function buildExport(records: TeaRecord[], dictVersion: number): ExportFile {
  return {
    formatVersion: 1,
    exportedAt: new Date().toISOString(),
    dictVersion,
    records
  }
}

export function parseImport(text: string): ImportResult {
  let data: unknown
  try {
    data = JSON.parse(text)
  } catch {
    return { ok: false, reason: 'JSON 解析失败，请确认选的是导出文件' }
  }

  const records = Array.isArray(data)
    ? data
    : (data as { records?: unknown } | null)?.records

  if (!Array.isArray(records)) {
    return { ok: false, reason: '文件里没有 records 字段' }
  }
  const valid = records.filter(
    (r) => r && typeof r === 'object' && typeof (r as TeaRecord).id === 'string'
  ) as TeaRecord[]
  if (valid.length === 0) {
    return { ok: false, reason: '文件里没有可导入的记录' }
  }
  return { ok: true, payload: { records: valid } }
}
