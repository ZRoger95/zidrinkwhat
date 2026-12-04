import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import TeaPicker from './TeaPicker.vue'
import { builtinDict } from '@/lib/dict'

const dict = builtinDict()
const mountPicker = () => mount(TeaPicker, { props: { dict } })

describe('TeaPicker', () => {
  it('左列固定四个产区族', () => {
    const w = mountPicker()
    expect(w.findAll('[data-family]')).toHaveLength(4)
  })

  it('选中族后右列只显示该族条目，卡片两行', async () => {
    const w = mountPicker()
    await w.find('[data-family="dancong"]').trigger('click')
    const cards = w.findAll('[data-entry]')

    expect(cards.length).toBe(16)
    expect(cards[0].text()).toMatch(/香|焙|品种/)
  })

  it('单丛按香型分组出现小标题', async () => {
    const w = mountPicker()
    await w.find('[data-family="dancong"]').trigger('click')
    expect(w.findAll('[data-group-label]').length).toBeGreaterThan(1)
  })

  it('铁观音的第三层在原地展开', async () => {
    const w = mountPicker()
    await w.find('[data-family="anxi"]').trigger('click')
    await w.find('[data-entry="oolong.anxi.tieguanyin"]').trigger('click')

    expect(w.findAll('[data-entry="oolong.anxi.tieguanyin.qingxiang"]')).toHaveLength(1)
  })

  it('搜索别名直接给出命中项', async () => {
    const w = mountPicker()
    await w.find('[data-search]').setValue('鸭屎香')
    await w.find('[data-hit="oolong.dancong.yinhuaxiang"]').trigger('click')

    expect(w.emitted('select')![0][0]).toMatchObject({ name: '银花香' })
  })

  it('底部有记白开水的入口', async () => {
    const w = mountPicker()
    await w.find('[data-family="dancong"]').trigger('click')
    await w.find('[data-act="water"]').trigger('click')

    expect(w.emitted('water')).toHaveLength(1)
  })
})
