import fc from 'fast-check'
import { describe, expect, it } from 'vitest'
import { convert } from '../src/index.js'

describe('convert (Phase 2 ダミー実装)', () => {
  it('同一記法への変換は原文をそのまま返し、警告を出さない', () => {
    const result = convert('# 見出し', 'markdown', 'markdown')

    expect(result.output).toBe('# 見出し')
    expect(result.warnings).toEqual([])
  })

  it('未実装の変換は原文をパススルーし、警告を残す（SPEC 2.4）', () => {
    const result = convert('# 見出し', 'markdown', 'backlog')

    expect(result.output).toBe('# 見出し')
    expect(result.warnings).toHaveLength(1)
    expect(result.warnings[0]?.line).toBe(1)
  })

  it('入力を黙って落とさない（任意の入力で output が非空である）', () => {
    fc.assert(
      fc.property(fc.string({ minLength: 1 }), (source) => {
        const result = convert(source, 'markdown', 'backlog')
        return result.output.length > 0
      }),
    )
  })
})
