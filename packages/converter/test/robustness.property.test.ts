import fc from 'fast-check'
import { describe, expect, it } from 'vitest'
import { convert } from '../src/index.js'

/** Markdown / Backlog どちらでも意味を持つ記号を含む、荒い入力の生成器 */
const messyLine = fc.string({
  unit: fc.constantFrom('a', 'あ', '*', '-', '+', '>', '{', '}', '#', '[', ']', '|', ' ', '\\'),
  maxLength: 24,
})
const messySource = fc.array(messyLine, { maxLength: 12 }).map((lines) => lines.join('\n'))

describe('頑健性の性質', () => {
  it('非空入力なら output も非空になる（黙って落とさない）', () => {
    fc.assert(
      fc.property(messySource, (source) => {
        fc.pre(source.trim() !== '')

        const toBacklog = convert(source, 'markdown', 'backlog')
        const toMarkdown = convert(source, 'backlog', 'markdown')

        expect(toBacklog.output.trim()).not.toBe('')
        expect(toMarkdown.output.trim()).not.toBe('')
      }),
      { numRuns: 1000 },
    )
  })

  /**
   * 内容が残ったかどうかだけを見るための正規化。次の2つは仕様上の差分であり
   * 「黙って落とした」ことにはならないため吸収する。
   * - バックスラッシュ: エスケープは出力側で必要なぶんを再計算する仕様であり、
   *   入力のバックスラッシュを機械的に維持しない（syntax-mapping.md 2章「エスケープ」）
   * - 数値文字参照: remark-stringify は記号に飲まれる文字を `&#x61;` の形で出力する。
   *   字面は変わるが文字は保たれているため復号して比べる
   * - 空白の量（`>a` と `> a`、リストのインデント）は記法上の表現差である
   */
  function normalize(text: string): string {
    return (
      text
        .replace(/&#x([0-9a-f]+);/gi, (_, hex: string) =>
          String.fromCodePoint(Number.parseInt(hex, 16)),
        )
        .replace(/&#(\d+);/g, (_, dec: string) => String.fromCodePoint(Number(dec)))
        .replace(/\\/g, '')
        // インラインの囲み記号は記法間で字面が変わるのが正しい挙動
        // （`**` ⇔ `''`、`*` ⇔ `'''`、`~~` ⇔ `%%`）。囲まれた語が消えれば検出できる
        .replace(/['*~%_]/g, '')
        // 表のセルの余白は記法差（GFM は詰め物を入れ、Backlog は入れない）
        .replace(/\s*\|\s*/g, '|')
        .trim()
        .replace(/\s+/g, ' ')
    )
  }

  /**
   * 行頭のブロックマーカーを落とす。マーカーは記法間で字面が変わるのが正しい挙動
   * （`# ` ⇔ `* `、`1. ` ⇔ `+ `、`- ` の深さ表現、`+ + a` のような入れ子）なので、
   * 比較の対象はマーカーより後ろの内容とする。ATX 見出しの行末の閉じ記号
   * （`# a #` の末尾 `#`）も CommonMark 上は構文であって内容ではないため落とす。
   * 行そのものが消える欠陥（隣接ブロックの飲み込み等）はこれでも検出できる。
   */
  function stripMarker(line: string): string {
    let rest = line
    for (;;) {
      let stripped = rest
        .replace(/^[ \t]*(?:>[ \t]*)+/, '')
        .replace(/^[ \t]*(?:#{1,6}|[*+-]+|\d+[.)])(?=[ \t])[ \t]*/, '')
      // ATX 見出しの閉じ記号は、行が `#` で開く見出し行のときにだけ意味を持つ
      if (/^[ \t]*#{1,6}[ \t]/.test(rest)) {
        stripped = stripped.replace(/[ \t]+#+[ \t]*$/, '')
      }
      if (stripped === rest) {
        return rest
      }
      rest = stripped
    }
  }

  it('入力の各非空行は output か warnings[].source のどちらかに残る（黙って落とさない）', () => {
    fc.assert(
      fc.property(messySource, (source) => {
        for (const from of ['markdown', 'backlog'] as const) {
          const to = from === 'markdown' ? ('backlog' as const) : ('markdown' as const)
          const { output, warnings } = convert(source, from, to)
          const haystacks = [output, ...warnings.map((w) => w.source)].map(normalize)

          for (const line of source.split('\n')) {
            // 記号だけの行は失われうる「内容」を持たない（マーカーそのものは変換対象）
            if (!/[\p{L}\p{N}]/u.test(line)) {
              continue
            }
            const text = normalize(stripMarker(line))
            const kept = haystacks.some((haystack) => haystack.includes(text))
            expect({ from, text, kept }).toEqual({ from, text, kept: true })
          }
        }
      }),
      { numRuns: 1000 },
    )
  })

  it('警告の行番号は 1 以上、かつ元テキストの行数以内である', () => {
    fc.assert(
      fc.property(messySource, (source) => {
        const lineCount = source.split('\n').length

        for (const direction of ['markdown', 'backlog'] as const) {
          const to = direction === 'markdown' ? ('backlog' as const) : ('markdown' as const)
          for (const warning of convert(source, direction, to).warnings) {
            expect(warning.line).toBeGreaterThanOrEqual(1)
            expect(warning.line).toBeLessThanOrEqual(lineCount)
          }
        }
      }),
      { numRuns: 1000 },
    )
  })
})
