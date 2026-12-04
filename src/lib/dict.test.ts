import { builtinDict, labelOf, loadDict, resolveTea } from './dict'

const builtin = builtinDict()

it('远端版本更新时覆盖缓存', async () => {
  const remote = { ...builtin, version: 9 }
  const d = await loadDict({
    fetchRemote: async () => remote,
    readCache: async () => builtin,
    writeCache: async () => {}
  })
  expect(d.version).toBe(9)
})

it('远端版本不新时用缓存', async () => {
  const cached = { ...builtin, version: 5 }
  const d = await loadDict({
    fetchRemote: async () => ({ ...builtin, version: 4 }),
    readCache: async () => cached,
    writeCache: async () => {}
  })
  expect(d.version).toBe(5)
})

it('远端失败时用缓存', async () => {
  const cached = { ...builtin, version: 3 }
  const d = await loadDict({
    fetchRemote: async () => {
      throw new Error('offline')
    },
    readCache: async () => cached,
    writeCache: async () => {}
  })
  expect(d.version).toBe(3)
})

it('缓存也没有时用内置', async () => {
  const d = await loadDict({
    fetchRemote: async () => null,
    readCache: async () => null,
    writeCache: async () => {}
  })
  expect(d.entries.length).toBe(builtin.entries.length)
})

it('旧 id 通过 redirects 解析到新条目', () => {
  const d = { ...builtin, redirects: { 'old.id': 'oolong.dancong.guihuaxiang' } }
  expect(resolveTea(d, 'old.id')?.id).toBe('oolong.dancong.guihuaxiang')
})

it('teaId 找不到时回落到 labelSnapshot', () => {
  expect(labelOf({ teaId: 'gone', labelSnapshot: '凤凰单丛 · 桂花香' }, builtin)).toBe(
    '凤凰单丛 · 桂花香'
  )
})

it('什么都不知道时给「未知茶」', () => {
  expect(labelOf({}, builtin)).toBe('未知茶')
})
