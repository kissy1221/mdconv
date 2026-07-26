import { describe, expect, it } from 'vitest'
import { fromBacklog } from '../../../src/backlog/parse/index.js'
import { createContext } from '../../../src/context.js'
import { stringifyMarkdown } from '../../../src/markdown/stringify.js'
import { WARNING_REASONS } from '../../../src/warnings.js'

function parse(backlog: string) {
  const ctx = createContext(backlog)
  return { markdown: stringifyMarkdown(fromBacklog(backlog, ctx)), warnings: ctx.warnings }
}

describe('リストのパース', () => {
  it('ハイフンの個数をネスト深さにする', () => {
    const { markdown } = parse('- a\n-- b\n--- c\n')

    expect(markdown).toBe('- a\n  - b\n    - c\n')
  })

  it('--- を水平線として解釈しない（3階層目の箇条書きである）', () => {
    const ctx = createContext('--- c\n')

    expect(fromBacklog('--- c\n', ctx).children[0]?.type).toBe('list')
  })

  it('プラスを番号付きリストにする', () => {
    const { markdown } = parse('+ a\n+ b\n')

    expect(markdown).toBe('1. a\n2. b\n')
  })

  it('チェックリストを復元する', () => {
    const { markdown } = parse('- [x] done\n- [ ] todo\n')

    // bullet 文字は markdown/stringify.ts の bullet: '-' 固定オプションに従う。
    // remark-gfm はチェックリスト項目でも bullet 選択を上書きしないため '-' になる。
    expect(markdown).toBe('- [x] done\n- [ ] todo\n')
  })

  it('ネストしたチェックリストを復元する', () => {
    const { markdown } = parse('- [ ] a\n-- [x] b\n')

    expect(markdown).toBe('- [ ] a\n  - [x] b\n')
  })

  it('リストの直後の空行で終端する', () => {
    const { markdown } = parse('- a\n\nb\n')

    expect(markdown).toBe('- a\n\nb\n')
  })

  it('同じ深さでマーカー種別が混在すると先頭項目の種別に統一して警告する', () => {
    const { markdown, warnings } = parse('- a\n+ b\n')

    expect(markdown).toBe('- a\n- b\n')
    expect(warnings).toHaveLength(1)
    expect(warnings[0]?.reason).toBe(WARNING_REASONS.listMarkerMixed)
    expect(warnings[0]?.source).toBe('+ b')
    expect(warnings[0]?.line).toBe(2)
  })

  it('異なる深さでのマーカー種別変化は警告しない（入れ子の別種リストになる）', () => {
    const { markdown, warnings } = parse('- a\n++ b\n')

    expect(markdown).toBe('- a\n  1. b\n')
    expect(warnings).toEqual([])
  })

  it('深度が2以上飛ぶ場合、空の親項目を補う', () => {
    const { markdown, warnings } = parse('- a\n--- c\n')

    expect(markdown).toBe('- a\n  - - c\n')
    expect(warnings).toEqual([])
  })

  it('深度が飛んだ後に飛ばされた深さへ戻る場合、中間の項目が失われない', () => {
    const { markdown, warnings } = parse('- a\n--- c\n-- b\n')

    expect(markdown).toBe('- a\n  - - c\n  - b\n')
    expect(warnings).toEqual([])
  })
})
