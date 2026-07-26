import { describe, expect, it } from 'vitest'
import { fromBacklog } from '../../../src/backlog/parse/index.js'
import { createContext } from '../../../src/context.js'
import { stringifyMarkdown } from '../../../src/markdown/stringify.js'
import { WARNING_REASONS } from '../../../src/warnings.js'

function parse(backlog: string) {
  const ctx = createContext(backlog)
  const root = fromBacklog(backlog, ctx)
  return { root, markdown: stringifyMarkdown(root), warnings: ctx.warnings }
}

/**
 * 空行を挟まずにテキスト行の直後へ置かれたブロックは、
 * 直前のテキストに飲み込まれてはならない（SPEC 2.4「黙って落とさない」）。
 */
describe('空行なしで隣接するブロックのパース', () => {
  it('段落の次の行の見出しを見出しとして認識する', () => {
    const { root, markdown } = parse('a\n* 見出し\n')

    expect(root.children.map((node) => node.type)).toEqual(['paragraph', 'heading'])
    expect(markdown).toBe('a\n\n# 見出し\n')
  })

  it('段落の次の行のリストをリストとして認識する', () => {
    const { root, markdown } = parse('a\n- item\n- item2\n')

    expect(root.children.map((node) => node.type)).toEqual(['paragraph', 'list'])
    expect(markdown).toBe('a\n\n- item\n- item2\n')
  })

  it('段落の次の行の引用を引用として認識する', () => {
    const { root, markdown } = parse('a\n> quote\n')

    expect(root.children.map((node) => node.type)).toEqual(['paragraph', 'blockquote'])
    expect(markdown).toBe('a\n\n> quote\n')
  })

  it('段落の次の行のネスト引用で nestedBlockquote 警告が出る', () => {
    const { markdown, warnings } = parse('a\n>> nested\n')

    expect(markdown).toBe('a\n\n>> nested\n')
    expect(warnings).toHaveLength(1)
    expect(warnings[0]?.reason).toBe(WARNING_REASONS.nestedBlockquote)
    expect(warnings[0]?.source).toBe('>> nested')
    expect(warnings[0]?.line).toBe(2)
  })

  it('段落の次の行の #contents で contents 警告が出る', () => {
    const { markdown, warnings } = parse('a\n#contents\n')

    expect(markdown).toBe('a\n\n#contents\n')
    expect(warnings).toHaveLength(1)
    expect(warnings[0]?.reason).toBe(WARNING_REASONS.contents)
    expect(warnings[0]?.line).toBe(2)
  })

  it('段落の次の行のコードブロックをコードとして認識する', () => {
    const { root, markdown } = parse('a\n{code}\nx\n{/code}\n')

    expect(root.children.map((node) => node.type)).toEqual(['paragraph', 'code'])
    expect(markdown).toBe('a\n\n```\nx\n```\n')
  })

  it('ブロックの直後に空行なしで続くテキストは段落になる', () => {
    const { root, markdown } = parse('* 見出し\na\n')

    expect(root.children.map((node) => node.type)).toEqual(['heading', 'paragraph'])
    expect(markdown).toBe('# 見出し\n\na\n')
  })
})
