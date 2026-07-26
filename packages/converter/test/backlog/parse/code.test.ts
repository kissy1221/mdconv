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
