import { buildExport, parseImport } from './exportImport'
import { makeRecord } from '@/test/helpers'

it('导出的文件能被自己解析回来', () => {
  const file = buildExport([makeRecord()], 1)
  const parsed = parseImport(JSON.stringify(file))
  expect(parsed.ok).toBe(true)
  if (parsed.ok) {
    expect(parsed.payload.records).toHaveLength(1)
  }
})

it('坏 JSON 给出原因，不抛异常', () => {
  const parsed = parseImport('{oops')
  expect(parsed.ok).toBe(false)
  if (!parsed.ok) {
    expect(parsed.reason).toContain('JSON')
  }
})

it('缺 records 字段被拒绝', () => {
  expect(parseImport('{"foo":1}').ok).toBe(false)
})

it('空数组被拒绝', () => {
  expect(parseImport('{"records":[]}').ok).toBe(false)
})
