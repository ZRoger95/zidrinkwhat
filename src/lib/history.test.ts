import { aggregate, groupByMonth } from './history'
import { builtinDict } from './dict'
import { makeRecord } from '@/test/helpers'

it('按月分组，跨年时 key 带年份', () => {
  const groups = groupByMonth([
    makeRecord({ id: 'a', date: '2026-12-04' }),
    makeRecord({ id: 'b', date: '2026-12-01' }),
    makeRecord({ id: 'c', date: '2025-12-31' }),
  ])
  expect(groups.map((g) => g.key)).toEqual(['2026-12', '2025-12'])
})

it('月内按日期倒序', () => {
  const groups = groupByMonth([
    makeRecord({ id: 'a', date: '2026-12-01', createdAt: 1 }),
    makeRecord({ id: 'b', date: '2026-12-04', createdAt: 1 }),
  ])
  expect(groups[0].items[0].date).toBe('2026-12-04')
})

it('按香型聚合，白开水不算', () => {
  const rows = aggregate(
    [
      makeRecord({ teaId: 'oolong.dancong.guihuaxiang' }),
      makeRecord({ teaId: 'oolong.dancong.milanxiang' }),
      makeRecord({ kind: 'water' }),
    ],
    builtinDict(),
    'aroma',
  )
  expect(rows.map((r) => r.label)).toEqual(['桂花香型', '蜜香型'])
  expect(rows[0].count).toBe(1)
})
