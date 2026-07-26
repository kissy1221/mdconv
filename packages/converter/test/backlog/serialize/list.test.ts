import { describe, expect, it } from 'vitest'
import { toBacklog } from '../../../src/backlog/serialize/index.js'
import { createContext } from '../../../src/context.js'
import { parseMarkdown } from '../../../src/markdown/parse.js'
import { WARNING_REASONS } from '../../../src/warnings.js'

function serialize(markdown: string) {
  const ctx = createContext(markdown)
  return { output: toBacklog(parseMarkdown(markdown), ctx), warnings: ctx.warnings }
}

describe('リストのシリアライズ', () => {
  it('箇条書きのネストをハイフンの個数で表す', () => {
    const { output } = serialize('- a\n  - b\n    - c\n')

    expect(output).toBe('- a\n-- b\n--- c\n')
  })

  it('番号付きリストはプラスで表す', () => {
    const { output } = serialize('1. a\n2. b\n')

    expect(output).toBe('+ a\n+ b\n')
  })

  it('番号付きリストのネストもプラスの個数で表す', () => {
    const { output } = serialize('1. a\n   1. b\n')

    expect(output).toBe('+ a\n++ b\n')
  })

  it('開始番号が1以外なら警告する', () => {
    const { output, warnings } = serialize('3. a\n')

    expect(output).toBe('+ a\n')
    expect(warnings).toHaveLength(1)
    expect(warnings[0]?.reason).toBe(WARNING_REASONS.orderedListStart)
    expect(warnings[0]?.source).toBe('3')
  })

  it('チェックリストを変換する', () => {
    const { output, warnings } = serialize('- [x] done\n- [ ] todo\n')

    expect(output).toBe('- [x] done\n- [ ] todo\n')
    expect(warnings).toEqual([])
  })

  it('チェックリストのネストもハイフンの個数で表す', () => {
    const { output } = serialize('- [ ] a\n  - [x] b\n')

    expect(output).toBe('- [ ] a\n-- [x] b\n')
  })
})
