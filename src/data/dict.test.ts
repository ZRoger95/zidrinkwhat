import dict from './dict.json'
import type { Dict } from './types'

// eslint-disable-next-line no-restricted-syntax
const d = dict as unknown as Dict

it('条目不少于 50 条', () => {
  expect(d.entries.length).toBeGreaterThanOrEqual(50)
})

it('id 全局唯一', () => {
  const ids = d.entries.map((e) => e.id)
  expect(new Set(ids).size).toBe(ids.length)
})

it('family 只有四种', () => {
  const ok = new Set(['wuyi', 'anxi', 'dancong', 'taiwan'])
  d.entries.forEach((e) => expect(ok.has(e.family)).toBe(true))
})

it('产地字段拆成三级字符串', () => {
  d.entries.forEach((e) => {
    expect(typeof e.region.province).toBe('string')
    expect(typeof e.region.county).toBe('string')
  })
  const guihua = d.entries.find((e) => e.name === '桂花香')!
  expect(guihua.region.province).toBe('广东省')
  expect(guihua.region.county).toBe('潮安区')
})

it('四个产区族作为顶层节点，且族下条目挂在族上', () => {
  const tops = d.entries.filter((e) => e.parentId === null)
  expect(tops.map((e) => e.family).sort()).toEqual(['anxi', 'dancong', 'taiwan', 'wuyi'])
  const dancong = tops.find((e) => e.family === 'dancong')!
  const rows = d.entries.filter((e) => e.parentId === dancong.id)
  expect(rows.length).toBe(16)
})

it('带版本号', () => {
  expect(d.version).toBeGreaterThanOrEqual(1)
})
