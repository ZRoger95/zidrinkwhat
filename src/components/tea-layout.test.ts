import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'

/**
 * jsdom 没有布局引擎，无法断言像素几何；这里守住两条直接决定布局的样式契约，
 * 真实渲染已在浏览器（pointer 与 scroll-snap 两种驱动）下另行验证。
 */
const read = (relative: string): string => readFileSync(fileURLToPath(new URL(relative, import.meta.url)), 'utf8')

function rule(source: string, selector: string): string {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  const match = new RegExp(`${escaped}\\s*\\{`).exec(source)
  if (!match) {
    return ''
  }
  const open = match.index + match[0].length - 1
  const close = source.indexOf('}', open)
  return source.slice(open + 1, close)
}

function zIndex(declarations: string): number {
  const match = declarations.match(/z-index:\s*(\d+)/)
  return match ? Number(match[1]) : NaN
}

describe('TeaPicker 选项行高契约', () => {
  const source = read('./TeaPicker.vue')

  it('右列网格按内容撑开行，避免定高网格把选项压到 min-height 导致文字溢出按钮', () => {
    const colRight = rule(source, '.col-right')
    expect(colRight).toMatch(/grid-auto-rows:\s*min-content/)
  })
})

describe('TeaConfirmSheet 抽屉定位契约', () => {
  const source = read('./tea-confirm.css')

  it('抽屉内容不自定位，把 position 与平移交给 ui-sdk Drawer', () => {
    const sheet = rule(source, '.tea-sheet')
    expect(sheet).toMatch(/position:\s*relative/)
    expect(sheet).not.toMatch(/position:\s*fixed/)
    expect(sheet).not.toMatch(/bottom\s*:/)
  })

  it('视口层级高于遮罩，确认按钮不被遮挡层盖住', () => {
    const backdrop = rule(source, '.tea-backdrop')
    const viewport = rule(source, "[data-slot='drawer-viewport']:has(.tea-sheet)")
    expect(zIndex(backdrop)).toBe(40)
    expect(zIndex(viewport)).toBeGreaterThan(zIndex(backdrop))
  })
})
