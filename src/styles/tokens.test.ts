import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

const css = readFileSync(resolve(process.cwd(), 'src/styles/tokens.css'), 'utf8')
const htmlBlock = css.match(/html\s*\{([^}]*)\}/)?.[1] ?? ''
const editableBlock = css.match(/input\s*,\s*textarea\s*,\s*\[contenteditable\]\s*\{([^}]*)\}/)?.[1] ?? ''

it('根元素禁用文本选择', () => {
  expect(htmlBlock).toMatch(/(?:^|;)\s*-webkit-user-select:\s*none/)
  expect(htmlBlock).toMatch(/(?:^|;)\s*user-select:\s*none/)
})

it('可编辑字段恢复可选', () => {
  expect(editableBlock).toMatch(/(?:^|;)\s*-webkit-user-select:\s*text/)
  expect(editableBlock).toMatch(/(?:^|;)\s*user-select:\s*text/)
})

it('点按闪光透明', () => {
  expect(htmlBlock).toMatch(/-webkit-tap-highlight-color:\s*transparent/)
})

it('iOS 长按 callout 关闭', () => {
  expect(htmlBlock).toMatch(/-webkit-touch-callout:\s*none/)
})

it('禁双击缩放但保留捏合', () => {
  expect(htmlBlock).toMatch(/touch-action:\s*manipulation/)
})

it('抑制整页下拉橡皮筋', () => {
  expect(htmlBlock).toMatch(/overscroll-behavior-y:\s*none/)
})
