import { describe, expect, it } from 'vitest'
import { parseInline } from '../../../src/backlog/parse/inline.js'

describe('parseInline', () => {
  it('Backlog の囲み記号を mdast のノードにする', () => {
    expect(parseInline("''太字''")).toEqual([
      { type: 'strong', children: [{ type: 'text', value: '太字' }] },
    ])
    expect(parseInline("'''斜体'''")).toEqual([
      { type: 'emphasis', children: [{ type: 'text', value: '斜体' }] },
    ])
    expect(parseInline('%%打ち消し%%')).toEqual([
      { type: 'delete', children: [{ type: 'text', value: '打ち消し' }] },
    ])
  })

  // Backlog は ''=太字 / '''=斜体 と記号長が逆転している。短い方を先に試すと
  // 斜体が「空の太字 + 文字 + 空の太字」に化ける
  it('斜体を太字2つとして誤読しない', () => {
    expect(parseInline("'''a'''")).toEqual([
      { type: 'emphasis', children: [{ type: 'text', value: 'a' }] },
    ])
  })

  it('前後の地の文と混在できる', () => {
    expect(parseInline("これは''強調''です")).toEqual([
      { type: 'text', value: 'これは' },
      { type: 'strong', children: [{ type: 'text', value: '強調' }] },
      { type: 'text', value: 'です' },
    ])
  })

  it('入れ子にできる', () => {
    expect(parseInline("''太字と%%打ち消し%%''")).toEqual([
      {
        type: 'strong',
        children: [
          { type: 'text', value: '太字と' },
          { type: 'delete', children: [{ type: 'text', value: '打ち消し' }] },
        ],
      },
    ])
  })

  it('閉じ記号がなければただの文字として扱う', () => {
    expect(parseInline("''閉じない")).toEqual([{ type: 'text', value: "''閉じない" }])
  })

  it('Markdown の記法は Backlog では地の文である', () => {
    expect(parseInline('**bold**')).toEqual([{ type: 'text', value: '**bold**' }])
  })

  it('空文字列は空になる', () => {
    expect(parseInline('')).toEqual([])
  })
})
