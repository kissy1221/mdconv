import { describe, expect, it } from 'vitest'
import { toBacklog } from '../../../src/backlog/serialize/index.js'
import { createContext } from '../../../src/context.js'
import { parseMarkdown } from '../../../src/markdown/parse.js'
import { WARNING_REASONS } from '../../../src/warnings.js'

function serialize(markdown: string) {
  const ctx = createContext(markdown)
  return { output: toBacklog(parseMarkdown(markdown), ctx), warnings: ctx.warnings }
}

describe('引用と水平線のシリアライズ', () => {
  it('1段の引用はそのまま > で出力する', () => {
    const { output, warnings } = serialize('> quoted\n')

    expect(output).toBe('> quoted\n')
    expect(warnings).toEqual([])
  })

  it('引用内の複数段落を行ごとに > で出力する', () => {
    const { output } = serialize('> a\n>\n> b\n')

    expect(output).toBe('> a\n>\n> b\n')
  })

  it('2段以上のネスト引用は原文のまま出力して警告する', () => {
    const { output, warnings } = serialize('> > nested\n')

    expect(output).toBe('> > nested\n')
    expect(warnings).toHaveLength(1)
    expect(warnings[0]?.reason).toBe(WARNING_REASONS.nestedBlockquote)
  })

  it('引用内のコードブロックは原文のまま出力し警告する', () => {
    const markdown = '> ```\n> code\n> ```\n'
    const { output, warnings } = serialize(markdown)

    expect(output).toBe('> ```\n> code\n> ```\n')
    expect(warnings).toHaveLength(1)
    expect(warnings[0]?.reason).toBe(WARNING_REASONS.blockquoteBlockContent)
  })

  it('引用内のリストは原文のまま出力し警告する', () => {
    const markdown = '> - a\n> - b\n'
    const { output, warnings } = serialize(markdown)

    expect(output).toBe('> - a\n> - b\n')
    expect(warnings).toHaveLength(1)
    expect(warnings[0]?.reason).toBe(WARNING_REASONS.blockquoteBlockContent)
  })

  it('引用内の見出しは原文のまま出力し警告する', () => {
    const markdown = '> # heading\n'
    const { output, warnings } = serialize(markdown)

    expect(output).toBe('> # heading\n')
    expect(warnings).toHaveLength(1)
    expect(warnings[0]?.reason).toBe(WARNING_REASONS.blockquoteBlockContent)
  })

  it('水平線は原文のまま出力して警告する', () => {
    const { output, warnings } = serialize('---\n')

    expect(output).toBe('---\n')
    expect(warnings).toHaveLength(1)
    expect(warnings[0]?.reason).toBe(WARNING_REASONS.thematicBreak)
    expect(warnings[0]?.line).toBe(1)
  })
})
