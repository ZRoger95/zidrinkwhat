import { builtinDict } from './dict'
import { computeCoverage, computeStreak } from './stats'
import { makeRecord } from '@/test/helpers'

const dict = builtinDict()
const GUIHUA = 'oolong.dancong.guihuaxiang'

it('白开水计入杯数和天数，不计入覆盖', () => {
  const tea = makeRecord({ id: 'a', date: '2026-12-04', teaId: GUIHUA })
  const water = makeRecord({ id: 'b', date: '2026-12-03', kind: 'water' })
  const r = computeCoverage([tea, water], dict)

  expect(r.cups).toBe(2)
  expect(r.days).toBe(2)
  expect(r.families).toEqual(['dancong'])
  expect(r.aromas).toEqual(['桂花香型'])
})

it('同一天多杯只算一天', () => {
  const r = computeCoverage(
    [
      makeRecord({ date: '2026-12-04', teaId: GUIHUA }),
      makeRecord({ date: '2026-12-04', teaId: GUIHUA })
    ],
    dict
  )
  expect(r.cups).toBe(2)
  expect(r.days).toBe(1)
})

it('连续天数按本地日期算', () => {
  const records = [
    makeRecord({ date: '2026-12-04' }),
    makeRecord({ date: '2026-12-03' }),
    makeRecord({ date: '2026-12-01' })
  ]
  expect(computeStreak(records, '2026-12-04')).toBe(2)
})

it('今天没记则连续为 0', () => {
  expect(computeStreak([makeRecord({ date: '2026-12-03' })], '2026-12-04')).toBe(0)
})

it('跨月连续不断', () => {
  const records = [makeRecord({ date: '2026-12-01' }), makeRecord({ date: '2026-11-30' })]
  expect(computeStreak(records, '2026-12-01')).toBe(2)
})
