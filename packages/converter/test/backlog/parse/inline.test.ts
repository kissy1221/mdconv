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

describe('parseInline のリンク', () => {
  it('[[表示>URL]] をリンクにする', () => {
    expect(parseInline('[[例>https://example.com]]')).toEqual([
      {
        type: 'link',
        url: 'https://example.com',
        title: null,
        children: [{ type: 'text', value: '例' }],
      },
    ])
  })

  it('[[表示:URL]] も受理する', () => {
    expect(parseInline('[[例:https://example.com]]')).toEqual([
      {
        type: 'link',
        url: 'https://example.com',
        title: null,
        children: [{ type: 'text', value: '例' }],
      },
    ])
  })

  it('[[URL]] は表示文字も URL にする', () => {
    expect(parseInline('[[https://example.com]]')).toEqual([
      {
        type: 'link',
        url: 'https://example.com',
        title: null,
        children: [{ type: 'text', value: 'https://example.com' }],
      },
    ])
  })

  it('裸の URL もリンクにする', () => {
    const nodes = parseInline('参考 https://example.com/a まで')

    expect(nodes.map((node) => node.type)).toEqual(['text', 'link', 'text'])
  })
})

describe('リンク記法の境界', () => {
  // 二重かっこは行内記法。改行をまたいでマッチさせると、離れた行の `]]` を
  // 構文として食べて内容が消える（性質テストが検出した欠陥）
  it('改行をまたいでリンクにしない', () => {
    expect(parseInline('[[\na>a]]')).toEqual([{ type: 'text', value: '[[\na>a]]' }])
  })

  it('課題キーはリンクにしない（第2段の警告パススルー対象）', () => {
    expect(parseInline('[[BLG-87]]')).toEqual([{ type: 'text', value: '[[BLG-87]]' }])
  })
})
