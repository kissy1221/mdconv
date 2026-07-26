import { describe, expect, it } from 'vitest'
import { createContext, sliceLines, trackLine, warn } from '../src/context.js'
import { WARNING_REASONS } from '../src/warnings.js'

describe('ConvertContext', () => {
  it('元テキストを行配列として保持する', () => {
    const ctx = createContext('a\nb\nc')

    expect(ctx.lines).toEqual(['a', 'b', 'c'])
    expect(ctx.line).toBe(1)
    expect(ctx.warnings).toEqual([])
  })

  it('警告に現在の行番号を付与する', () => {
    const ctx = createContext('a\nb')
    ctx.line = 2

    warn(ctx, WARNING_REASONS.thematicBreak, '---')

    expect(ctx.warnings).toEqual([
      { line: 2, reason: WARNING_REASONS.thematicBreak, source: '---' },
    ])
  })

  it('行番号を明示できる', () => {
    const ctx = createContext('a\nb')

    warn(ctx, WARNING_REASONS.contents, '#contents', 5)

    expect(ctx.warnings[0]?.line).toBe(5)
  })

  it('1-origin の行範囲で原文を切り出す', () => {
    const ctx = createContext('a\nb\nc')

    expect(sliceLines(ctx, 2, 3)).toBe('b\nc')
  })

  it('position を持つノードで行カーソルを更新する', () => {
    const ctx = createContext('a\nb\nc')

    expect(trackLine(ctx, { position: { start: { line: 3 } } })).toBe(3)
    expect(ctx.line).toBe(3)
  })

  it('position を持たないノードでは直近の行番号を引き継ぐ', () => {
    const ctx = createContext('a\nb\nc')
    trackLine(ctx, { position: { start: { line: 2 } } })

    expect(trackLine(ctx, {})).toBe(2)
    expect(ctx.line).toBe(2)
  })
})
