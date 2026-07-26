import { describe, expect, it } from 'vitest'
import { fromBacklog } from '../../../src/backlog/parse/index.js'
import { createContext } from '../../../src/context.js'
import { stringifyMarkdown } from '../../../src/markdown/stringify.js'
import { WARNING_REASONS } from '../../../src/warnings.js'

function parse(backlog: string) {
  const ctx = createContext(backlog)
  return { markdown: stringifyMarkdown(fromBacklog(backlog, ctx)), warnings: ctx.warnings }
}

describe('コードブロック・引用ブロック・目次のパース', () => {
  it('{code:java} をフェンスに変換する', () => {
    const { markdown, warnings } = parse('{code:java}\nint a;\n{/code}\n')

    expect(markdown).toBe('```java\nint a;\n```\n')
    expect(warnings).toEqual([])
  })

  it('{code} を言語なしフェンスに変換する', () => {
    const { markdown } = parse('{code}\nplain\n{/code}\n')

    expect(markdown).toBe('```\nplain\n```\n')
  })

  it('閉じタグがない場合は文書末までをコードとして扱い警告する', () => {
    const { markdown, warnings } = parse('{code}\na\nb\n')

    expect(markdown).toBe('```\na\nb\n```\n')
    expect(warnings).toHaveLength(1)
    expect(warnings[0]?.reason).toBe(WARNING_REASONS.unclosedBlock)
    expect(warnings[0]?.source).toBe('{code}')
  })

  it('{quote} を > 形式の引用に変換する', () => {
    const { markdown, warnings } = parse('{quote}\nquoted\n{/quote}\n')

    expect(markdown).toBe('> quoted\n')
    expect(warnings).toEqual([])
  })

  it('{quote} がコードブロックを含む場合は原文のまま残して警告する', () => {
    // syntax-mapping.md は {quote} の中にブロックマクロを置いたときの挙動を
    // 定義していない（V-3 未検証）。推測せず原文パススルーに倒す（設計 5.1）
    const { markdown, warnings } = parse('{quote}\n{code}\nx\n{/code}\n{/quote}\n')

    expect(markdown).toBe('{quote}\n{code}\nx\n{/code}\n{/quote}\n')
    expect(warnings).toHaveLength(1)
    expect(warnings[0]?.reason).toBe(WARNING_REASONS.blockquoteBlockContent)
    expect(warnings[0]?.source).toBe('{quote}\n{code}\nx\n{/code}\n{/quote}')
    expect(warnings[0]?.line).toBe(1)
  })

  it('{quote} が箇条書きを含む場合も原文のまま残して警告する', () => {
    const { markdown, warnings } = parse('{quote}\n- a\n{/quote}\n')

    expect(markdown).toBe('{quote}\n- a\n{/quote}\n')
    expect(warnings).toHaveLength(1)
    expect(warnings[0]?.reason).toBe(WARNING_REASONS.blockquoteBlockContent)
  })

  it('{quote} が見出しを含む場合も原文のまま残して警告する', () => {
    const { markdown, warnings } = parse('{quote}\n* h\n{/quote}\n')

    expect(markdown).toBe('{quote}\n* h\n{/quote}\n')
    expect(warnings).toHaveLength(1)
    expect(warnings[0]?.reason).toBe(WARNING_REASONS.blockquoteBlockContent)
  })

  it('{quote} が #contents を含む場合も原文のまま残して警告する', () => {
    const { markdown, warnings } = parse('{quote}\n#contents\n{/quote}\n')

    expect(markdown).toBe('{quote}\n#contents\n{/quote}\n')
    expect(warnings).toHaveLength(1)
    expect(warnings[0]?.reason).toBe(WARNING_REASONS.blockquoteBlockContent)
  })

  it('{quote} が > 行を含む場合も原文のまま残して警告する', () => {
    const { markdown, warnings } = parse('{quote}\n> a\n{/quote}\n')

    expect(markdown).toBe('{quote}\n> a\n{/quote}\n')
    expect(warnings).toHaveLength(1)
    expect(warnings[0]?.reason).toBe(WARNING_REASONS.blockquoteBlockContent)
  })

  it('{quote} が >> 行を含む場合も原文のまま残して警告する', () => {
    const { markdown, warnings } = parse('{quote}\n>> a\n{/quote}\n')

    expect(markdown).toBe('{quote}\n>> a\n{/quote}\n')
    expect(warnings).toHaveLength(1)
    expect(warnings[0]?.reason).toBe(WARNING_REASONS.blockquoteBlockContent)
  })

  it('複数段落だけの {quote} は従来どおり > 形式に変換する', () => {
    const { markdown, warnings } = parse('{quote}\na\n\nb\n{/quote}\n')

    expect(markdown).toBe('> a\n>\n> b\n')
    expect(warnings).toEqual([])
  })

  it('閉じない {quote} は文書末までを引用として扱い警告する', () => {
    const { markdown, warnings } = parse('{quote}\nquoted\n')

    expect(markdown).toBe('> quoted\n')
    expect(warnings).toHaveLength(1)
    expect(warnings[0]?.reason).toBe(WARNING_REASONS.unclosedBlock)
  })

  it('#contents は原文のまま残して警告する', () => {
    const { markdown, warnings } = parse('#contents\n')

    expect(markdown).toBe('#contents\n')
    expect(warnings).toHaveLength(1)
    expect(warnings[0]?.reason).toBe(WARNING_REASONS.contents)
  })
})
