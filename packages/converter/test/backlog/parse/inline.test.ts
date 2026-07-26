import { describe, expect, it } from 'vitest'
import { parseInline } from '../../../src/backlog/parse/inline.js'

describe('parseInline', () => {
  it('単一段落なら Markdown のインライン記法を保持する', () => {
    const nodes = parseInline('**bold** と `code`')

    expect(nodes.map((node) => node.type)).toEqual(['strong', 'text', 'inlineCode'])
  })

  it('複数ブロックに解析されるチャンクは原文そのままの text ノードに倒す', () => {
    // 先頭ブロックの children だけを返すと '- b' が消える。
    // 変換できないなら丸ごと原文で残すのが SPEC 2.4 の砦である
    expect(parseInline('a\n\n- b')).toEqual([{ type: 'text', value: 'a\n\n- b' }])
  })

  it('段落以外の単一ブロックも原文そのままの text ノードに倒す', () => {
    expect(parseInline('# heading')).toEqual([{ type: 'text', value: '# heading' }])
  })

  it('空文字列は空の text ノードになる', () => {
    expect(parseInline('')).toEqual([{ type: 'text', value: '' }])
  })
})
