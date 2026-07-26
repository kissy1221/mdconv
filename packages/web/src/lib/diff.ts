import { convert, type Format } from '@mdconv/converter'
import { other } from './format'

export type DiffKind = 'same' | 'removed' | 'added'

export interface DiffLine {
  kind: DiffKind
  text: string
  /** 原文側の行番号（removed / same のとき） */
  line?: number
}

/**
 * 行単位の差分（最長共通部分列）。
 * 依存を増やさず、往復チェックに必要な粒度だけを実装する。
 */
export function diffLines(before: readonly string[], after: readonly string[]): DiffLine[] {
  const table: number[][] = Array.from({ length: before.length + 1 }, () =>
    new Array<number>(after.length + 1).fill(0),
  )

  for (let i = before.length - 1; i >= 0; i -= 1) {
    for (let j = after.length - 1; j >= 0; j -= 1) {
      const row = table[i] as number[]
      const next = table[i + 1] as number[]
      row[j] =
        before[i] === after[j]
          ? (next[j + 1] as number) + 1
          : Math.max(next[j] as number, row[j + 1] as number)
    }
  }

  const result: DiffLine[] = []
  let i = 0
  let j = 0

  while (i < before.length && j < after.length) {
    if (before[i] === after[j]) {
      result.push({ kind: 'same', text: before[i] as string, line: i + 1 })
      i += 1
      j += 1
      continue
    }
    const down = (table[i + 1] as number[])[j] as number
    const right = (table[i] as number[])[j + 1] as number
    if (down >= right) {
      result.push({ kind: 'removed', text: before[i] as string, line: i + 1 })
      i += 1
    } else {
      result.push({ kind: 'added', text: after[j] as string })
      j += 1
    }
  }

  while (i < before.length) {
    result.push({ kind: 'removed', text: before[i] as string, line: i + 1 })
    i += 1
  }
  while (j < after.length) {
    result.push({ kind: 'added', text: after[j] as string })
    j += 1
  }

  return result
}

export interface RoundTrip {
  /** 原文を往復させた結果 */
  output: string
  diff: DiffLine[]
  /** 往復して元に戻ったか */
  lossless: boolean
}

/**
 * 原文を相手の記法へ変換し、また戻したものと比べる（SPEC 4.3）。
 * 変換の精度を自分から開示するための機能であり、差分が出ること自体は
 * 不具合ではなく、記法間で表現が違う箇所を示す。
 */
export function roundTrip(source: string, driver: Format): RoundTrip {
  const away = convert(source, driver, other(driver)).output
  const back = convert(away, other(driver), driver).output
  const diff = diffLines(source.split('\n'), back.split('\n'))

  return { output: back, diff, lossless: diff.every((line) => line.kind === 'same') }
}
