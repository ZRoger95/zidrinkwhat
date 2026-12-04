import { builtinDict } from './dict'
import { buildIndex, search } from './search'

const index = buildIndex(builtinDict().entries)

it('用别名能搜到正名', () => {
  const hits = search(index, '鸭屎香')
  expect(hits[0]?.name).toBe('银花香')
})

it('用产区族名能搜到该族条目', () => {
  expect(search(index, '单丛').length).toBeGreaterThan(5)
})

it('大小写与前后空格不影响结果', () => {
  expect(search(index, '  GABa ').length).toBe(1)
})

it('搜不到时返回空数组', () => {
  expect(search(index, '咖啡')).toEqual([])
})

it('空查询不返回全量', () => {
  expect(search(index, '   ')).toEqual([])
})
