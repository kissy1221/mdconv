import fc from 'fast-check'
import { describe, expect, it } from 'vitest'
import { convert } from '../src/index.js'
import { WARNING_REASONS } from '../src/warnings.js'

describe('convert', () => {
  it('同一記法への変換は原文をそのまま返し、警告を出さない', () => {
    const result = convert('# 見出し', 'markdown', 'markdown')

    expect(result.output).toBe('# 見出し')
    expect(result.warnings).toEqual([])
  })

  it('Markdown から Backlog 記法へ変換する', () => {
    const result = convert('# 見出し\n', 'markdown', 'backlog')

    expect(result.output).toBe('* 見出し\n')
    expect(result.warnings).toEqual([])
  })

  it('Backlog 記法から Markdown へ変換する', () => {
    const result = convert('* 見出し\n', 'backlog', 'markdown')

    expect(result.output).toBe('# 見出し\n')
    expect(result.warnings).toEqual([])
  })

  it('空入力は空出力・警告なしを返す', () => {
    expect(convert('', 'markdown', 'backlog')).toEqual({ output: '', warnings: [] })
    expect(convert('', 'backlog', 'markdown')).toEqual({ output: '', warnings: [] })
  })

  it('変換不能要素は原文を残して警告する', () => {
    const result = convert('---\n', 'markdown', 'backlog')

    expect(result.output).toContain('---')
    expect(result.warnings).toHaveLength(1)
    expect(result.warnings[0]?.line).toBe(1)
  })

  it('表は第1段の変換対象外のため、原文を残して警告する', () => {
    const source = '| a | b |\n| --- | --- |\n| 1 | 2 |\n'

    const result = convert(source, 'markdown', 'backlog')

    expect(result.output).toContain('| a | b |')
    expect(result.output).toContain('| 1 | 2 |')
    const warning = result.warnings.find((w) => w.reason === WARNING_REASONS.unsupportedNode)
    expect(warning).toBeDefined()
    expect(warning?.source).toContain('| a | b |')
    expect(warning?.line).toBe(1)
  })

  it('上流ライブラリが例外を投げる入力でも throw せず、原文を残して警告する', () => {
    const source = '*\n[\n]\na'

    const result = convert(source, 'markdown', 'backlog')

    expect(result.output).toContain(source)
    expect(result.warnings.some((w) => w.reason === WARNING_REASONS.parseFailed)).toBe(true)
  })
})

describe('convert の頑健性', () => {
  it('任意の入力で例外を投げない', () => {
    fc.assert(
      fc.property(
        fc.string(),
        fc.constantFrom('markdown' as const, 'backlog' as const),
        (source, from) => {
          const to = from === 'markdown' ? ('backlog' as const) : ('markdown' as const)
          convert(source, from, to)
          return true
        },
      ),
      { numRuns: 1000 },
    )
  })
})
