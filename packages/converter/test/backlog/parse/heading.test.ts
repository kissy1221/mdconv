import { describe, expect, it } from 'vitest'
import { fromBacklog } from '../../../src/backlog/parse/index.js'
import { createContext } from '../../../src/context.js'
import { stringifyMarkdown } from '../../../src/markdown/stringify.js'

function parse(backlog: string) {
  const ctx = createContext(backlog)
  return { markdown: stringifyMarkdown(fromBacklog(backlog, ctx)), warnings: ctx.warnings }
}

describe('見出しと段落のパース', () => {
  it('アスタリスクの個数を見出しレベルにする', () => {
    const { markdown } = parse('* a\n\n** b\n\n****** f\n')

    expect(markdown).toBe('# a\n\n## b\n\n###### f\n')
  })

  it('7個以上のアスタリスクは見出しにしない', () => {
    const ctx = createContext('******* g\n')

    expect(fromBacklog('******* g\n', ctx).children[0]?.type).toBe('paragraph')
  })

  it('連続する行を1つの段落にまとめる', () => {
    const { markdown } = parse('あい\nうえ\n')

    expect(markdown).toBe('あい\nうえ\n')
  })

  it('空行で段落を分ける', () => {
    const { markdown } = parse('a\n\nb\n')

    expect(markdown).toBe('a\n\nb\n')
  })

  it('空文字列は空の Root になる', () => {
    const ctx = createContext('')

    expect(fromBacklog('', ctx).children).toEqual([])
  })
})
