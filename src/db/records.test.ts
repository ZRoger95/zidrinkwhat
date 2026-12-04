import { beforeEach, describe, expect, it } from 'vitest'
import { clearAll, makeRecord } from '@/test/helpers'
import { importRecords, listAll, listByDate, putRecord } from './records'

beforeEach(async () => {
  await clearAll()
})

describe('records', () => {
  it('导入同一个文件两次不翻倍', async () => {
    const payload = { records: [makeRecord({ id: 'a' }), makeRecord({ id: 'b' })] }
    const first = await importRecords(payload)
    const second = await importRecords(payload)

    expect(first.added).toBe(2)
    expect(second.added).toBe(0)
    expect(await listAll()).toHaveLength(2)
  })

  it('同 id 取 createdAt 较新的一条', async () => {
    await putRecord(makeRecord({ id: 'a', createdAt: 1, note: '旧' }))
    const result = await importRecords({ records: [makeRecord({ id: 'a', createdAt: 2, note: '新' })] })

    expect(result.updated).toBe(1)
    const rows = await listAll()
    expect(rows[0].note).toBe('新')
  })

  it('按日期倒序列出，同日按录入顺序', async () => {
    await putRecord(makeRecord({ id: 'a', date: '2026-12-03', createdAt: 1 }))
    await putRecord(makeRecord({ id: 'b', date: '2026-12-04', createdAt: 2 }))
    await putRecord(makeRecord({ id: 'c', date: '2026-12-04', createdAt: 1 }))

    expect((await listAll()).map((r) => r.id)).toEqual(['c', 'b', 'a'])
  })

  it('按日期取当天记录', async () => {
    await putRecord(makeRecord({ id: 'a', date: '2026-12-04' }))
    await putRecord(makeRecord({ id: 'b', date: '2026-12-03' }))
    expect((await listByDate('2026-12-04')).map((r) => r.id)).toEqual(['a'])
  })

  it('裸数组也能导入', async () => {
    const result = await importRecords([makeRecord({ id: 'a' })])
    expect(result.added).toBe(1)
  })

  it('传入响应式对象也能写入（不被 Proxy 卡住）', async () => {
    const proxied = new Proxy(makeRecord({ id: 'r', note: '来自界面' }), {})
    await expect(putRecord(proxied)).resolves.toBeUndefined()

    const rows = await listAll()
    expect(rows[0].note).toBe('来自界面')
  })
})
