import { describe, expect, it } from 'vitest'
import { fromBacklog } from '../../../src/backlog/parse/index.js'
import { createContext } from '../../../src/context.js'
import { stringifyMarkdown } from '../../../src/markdown/stringify.js'
import { WARNING_REASONS } from '../../../src/warnings.js'

function parse(backlog: string) {
  const ctx = createContext(backlog)
  return { markdown: stringifyMarkdown(fromBacklog(backlog, ctx)), warnings: ctx.warnings }
}

describe('引用行のパース', () => {
  it('> 行を引用に変換する', () => {
    const { markdown, warnings } = parse('> quoted\n')

    expect(markdown).toBe('> quoted\n')
    expect(warnings).toEqual([])
  })

  it('連続する > 行を1つの引用にまとめる', () => {
    const { markdown } = parse('> a\n> b\n')

    expect(markdown).toBe('> a\n> b\n')
  })

  it('引用内の空行で段落を分ける', () => {
    const { markdown } = parse('> a\n>\n> b\n')

    expect(markdown).toBe('> a\n>\n> b\n')
  })

  it('>> は挙動未確定のため原文のまま残して警告する', () => {
    const { markdown, warnings } = parse('>> nested\n')

    expect(markdown).toBe('>> nested\n')
    expect(warnings).toHaveLength(1)
    expect(warnings[0]?.reason).toBe(WARNING_REASONS.nestedBlockquote)
    expect(warnings[0]?.source).toBe('>> nested')
  })

  it('> 行がコードブロックを含む場合は原文のまま残して警告する', () => {
    const { markdown, warnings } = parse('> {code}\n> x\n> {/code}\n')

    expect(markdown).toBe('> {code}\n> x\n> {/code}\n')
    expect(warnings).toHaveLength(1)
    expect(warnings[0]?.reason).toBe(WARNING_REASONS.blockquoteBlockContent)
    expect(warnings[0]?.source).toBe('> {code}\n> x\n> {/code}')
    expect(warnings[0]?.line).toBe(1)
  })

  it('> 行が箇条書きを含む場合も原文のまま残して警告する', () => {
    const { markdown, warnings } = parse('> - a\n')

    expect(markdown).toBe('> - a\n')
    expect(warnings).toHaveLength(1)
    expect(warnings[0]?.reason).toBe(WARNING_REASONS.blockquoteBlockContent)
  })

  it('> 行が見出しを含む場合も原文のまま残して警告する', () => {
    const { markdown, warnings } = parse('> * h\n')

    expect(markdown).toBe('> * h\n')
    expect(warnings).toHaveLength(1)
    expect(warnings[0]?.reason).toBe(WARNING_REASONS.blockquoteBlockContent)
  })

  it('> 行が #contents を含む場合も原文のまま残して警告する', () => {
    const { markdown, warnings } = parse('> #contents\n')

    expect(markdown).toBe('> #contents\n')
    expect(warnings).toHaveLength(1)
    expect(warnings[0]?.reason).toBe(WARNING_REASONS.blockquoteBlockContent)
  })
})
