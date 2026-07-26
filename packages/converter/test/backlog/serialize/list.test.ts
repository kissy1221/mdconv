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
    // source は該当元テキスト（SPEC 2.4）。失われた開始番号は原文の中に見える
    expect(warnings[0]?.source).toBe('3. a')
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

  it('ネストした番号付きリストの開始番号警告が、ネスト側の行番号を指す', () => {
    // '1. a\n   3. b\n' はCommonMark上「開始番号が1以外の番号付きリストは
    // 直前の段落に割り込めない」規則により、ネストしたリストではなく段落の
    // 折り返しテキストとして解釈されてしまう（ネストが発生しない）ため、
    // 空行を挟んでブロックを分離し、確実にネストした番号付きリストが
    // 生成される入力を用いる。
    const { output, warnings } = serialize('1. a\n\n   3. b\n')

    expect(output).toBe('+ a\n++ b\n')
    expect(warnings).toHaveLength(1)
    expect(warnings[0]?.reason).toBe(WARNING_REASONS.orderedListStart)
    expect(warnings[0]?.source).toBe('   3. b')
    expect(warnings[0]?.line).toBe(3)
  })

  it('loose なリスト項目の2つ目の段落が警告を伴って出力される', () => {
    const { output, warnings } = serialize('- first\n\n  second\n')

    expect(output).toBe('- first\nsecond\n')
    expect(warnings).toHaveLength(1)
    expect(warnings[0]?.reason).toBe(WARNING_REASONS.listItemBlock)
    // source は変換後の Backlog 記法ではなく該当元テキスト（SPEC 2.4）
    expect(warnings[0]?.source).toBe('  second')
    expect(warnings[0]?.line).toBe(3)
  })

  it('リスト項目の先頭がコードブロックの場合も警告が出る', () => {
    const { output, warnings } = serialize('- ```\n  code here\n  ```\n')

    expect(output).toBe('-\n{code}\ncode here\n{/code}\n')
    expect(warnings).toHaveLength(1)
    expect(warnings[0]?.reason).toBe(WARNING_REASONS.listItemBlock)
    expect(warnings[0]?.source).toBe('- ```\n  code here\n  ```')
    expect(warnings[0]?.line).toBe(1)
  })
})
