import { describe, expect, it } from 'vitest'
import { parseMarkdown } from '../../src/markdown/parse.js'
import { stringifyMarkdown } from '../../src/markdown/stringify.js'

describe('markdown アダプタ', () => {
  it('見出しを mdast に解析する', () => {
    const root = parseMarkdown('# 見出し')

    expect(root.type).toBe('root')
    expect(root.children[0]).toMatchObject({ type: 'heading', depth: 1 })
  })

  it('GFM のチェックリストを解析する', () => {
    const root = parseMarkdown('- [x] done')
    const list = root.children[0]

    expect(list).toMatchObject({ type: 'list' })
    expect((list as { children: { checked: boolean }[] }).children[0]?.checked).toBe(true)
  })

  it('mdast を Markdown に戻す', () => {
    const output = stringifyMarkdown(parseMarkdown('# 見出し\n'))

    expect(output).toBe('# 見出し\n')
  })

  it('箇条書きはハイフン・インデント1で出力する', () => {
    const output = stringifyMarkdown(parseMarkdown('* a\n  * b\n'))

    expect(output).toBe('- a\n  - b\n')
  })
})
