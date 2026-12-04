import { mount, flushPromises } from '@vue/test-utils'
import { beforeEach, describe, expect, it } from 'vitest'
import TodayView from './TodayView.vue'
import RecordCard from '@/components/RecordCard.vue'
import { clearAll, makeRecord, settle } from '@/test/helpers'
import { listByDate, putRecord } from '@/db/records'
import { builtinDict } from '@/lib/dict'

const GUIHUA = 'oolong.dancong.guihuaxiang'

beforeEach(async () => {
  await clearAll()
})

describe('TodayView', () => {
  it('当天没有记录时，用提问的方式给出上一款，不预填', async () => {
    await putRecord(makeRecord({ id: 'last', date: '2026-12-03', teaId: GUIHUA, labelSnapshot: '桂花香' }))
    const w = mount(TodayView, { props: { date: '2026-12-04' } })
    await settle()

    expect(w.text()).toContain('还是')
    expect(w.find('[data-act="confirm-last"]').text()).toContain('是，就它')
    expect(w.find('[data-act="confirm-last"]').exists()).toBe(true)
  })

  it('点「是，就它」写入与上一款相同的记录', async () => {
    await putRecord(makeRecord({ id: 'last', date: '2026-12-03', teaId: GUIHUA, roastLevel: 'light' }))
    const w = mount(TodayView, { props: { date: '2026-12-04' } })
    await settle()

    await w.find('[data-act="confirm-last"]').trigger('click')
    await settle()

    const rows = await listByDate('2026-12-04')
    expect(rows).toHaveLength(1)
    expect(rows[0].teaId).toBe(GUIHUA)
    expect(rows[0].roastLevel).toBe('light')
  })

  it('当天已有记录时仍然能再加一杯', async () => {
    await putRecord(makeRecord({ id: 'a', date: '2026-12-04', teaId: GUIHUA }))
    const w = mount(TodayView, { props: { date: '2026-12-04' } })
    await settle()

    expect(w.find('[data-act="new-cup"]').exists()).toBe(true)
    expect(w.findAll('[data-record]')).toHaveLength(1)
  })

  it('空白一天显示引导文案', async () => {
    const w = mount(TodayView, { props: { date: '2026-12-04' } })
    await settle()
    expect(w.text()).toContain('还没有记录')
  })
})

describe('RecordCard', () => {
  it('删除需要二次确认', async () => {
    const w = mount(RecordCard, {
      props: { record: makeRecord({ teaId: GUIHUA }), dict: builtinDict() }
    })
    await w.find('[data-act="delete"]').trigger('click')
    expect(w.emitted('delete')).toBeFalsy()

    await w.find('[data-act="delete-confirm"]').trigger('click')
    expect(w.emitted('delete')).toHaveLength(1)
  })

  it('白开水卡片给出「这不是水」', () => {
    const w = mount(RecordCard, {
      props: { record: makeRecord({ kind: 'water' }), dict: builtinDict() }
    })
    expect(w.find('[data-act="claim"]').exists()).toBe(true)
    expect(w.text()).toContain('白开水')
  })
})

