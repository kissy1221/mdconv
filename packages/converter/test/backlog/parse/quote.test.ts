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
})
