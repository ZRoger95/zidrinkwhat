import { builtinDict } from './dict'
import { computeBadges } from './badges'
import { makeRecord } from '@/test/helpers'

const dict = builtinDict()
const ROUGUI = 'oolong.wuyi.rougui'
const TIEGUANYIN = 'oolong.anxi.tieguanyin'
const GUIHUA = 'oolong.dancong.guihuaxiang'
const DONGDING = 'oolong.taiwan.dongding'

it('第一杯凭一条记录拿到', () => {
  const rec = makeRecord({ id: 'x', teaId: GUIHUA })
  const badge = computeBadges([rec], dict).find((b) => b.id === 'first-cup')!
  expect(badge.earned).toBe(true)
  expect(badge.evidenceIds).toEqual(['x'])
})

it('「四山」需要四个产区族各一杯', () => {
  const records = [
    makeRecord({ teaId: ROUGUI }),
    makeRecord({ teaId: TIEGUANYIN }),
    makeRecord({ teaId: GUIHUA })
  ]
  const badge = computeBadges(records, dict).find((b) => b.id === 'four-mountains')!
  expect(badge.earned).toBe(false)
  expect(badge.progress).toEqual({ have: 3, need: 4 })
})

it('集齐四个产区族后「四山」到手', () => {
  const records = [
    makeRecord({ teaId: ROUGUI }),
    makeRecord({ teaId: TIEGUANYIN }),
    makeRecord({ teaId: GUIHUA }),
    makeRecord({ teaId: DONGDING })
  ]
  expect(computeBadges(records, dict).find((b) => b.id === 'four-mountains')!.earned).toBe(true)
})

it('白开水不算香型，但能拿白开水彩蛋', () => {
  const records = [makeRecord({ kind: 'water', id: 'w' })]
  const badges = computeBadges(records, dict)
  expect(badges.find((b) => b.id === 'ten-aromas')!.progress.have).toBe(0)
  expect(badges.find((b) => b.id === 'water-first')!.earned).toBe(true)
})

it('连续七天记录拿到「七日」', () => {
  const dates = ['01', '02', '03', '04', '05', '06', '07'].map((d) => `2026-12-${d}`)
  const records = dates.map((date) => makeRecord({ date }))
  const badge = computeBadges(records, dict, '2026-12-07').find((b) => b.id === 'seven-days')!
  expect(badge.earned).toBe(true)
})
