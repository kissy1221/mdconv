import type { Paragraph, RootContent } from 'mdast'
import type { ConvertContext } from '../../context.js'
import { parseInline } from './inline.js'

export interface MatchResult {
  nodes: RootContent[]
  /**
   * 次に処理する行の添字。
   * 不変条件: 呼び出し時に渡された index より必ず大きいこと（next > index）。
   * これを満たさない結果は parseBlocks 側で非マッチ扱いとし、無限ループを防ぐ。
   */
  next: number
}

export type BlockMatcher = (
  lines: readonly string[],
  index: number,
  ctx: ConvertContext,
  baseLine: number,
) => MatchResult | null

/**
 * 行スキャナ。登録順にマッチャを試し、最初に成立したものを採用する。
 *
 * どのマッチャも成立しない行は保留バッファに溜め、
 * (1) いずれかのマッチャが成立した行、(2) 空行、(3) 入力の末尾 のいずれかで
 * 1つの段落として確定する。段落の組み立てをマッチャではなくスキャナの責務に
 * することで、直前がテキスト行であってもブロックの開始行が必ず認識される
 * （空行を挟まずに隣接するブロックが段落に飲み込まれない）。
 */
export function parseBlocks(
  lines: readonly string[],
  ctx: ConvertContext,
  baseLine: number,
  matchers: readonly BlockMatcher[],
): RootContent[] {
  const nodes: RootContent[] = []
  const pending: string[] = []
  let pendingFrom = 0
  let index = 0

  const flushPending = (): void => {
    if (pending.length === 0) {
      return
    }
    const paragraph: Paragraph = {
      type: 'paragraph',
      children: parseInline(pending.join('\n'), ctx, baseLine + pendingFrom),
    }
    nodes.push(paragraph)
    pending.length = 0
  }

  while (index < lines.length) {
    ctx.line = baseLine + index
    const line = lines[index] ?? ''
    if (line.trim() === '') {
      flushPending()
      index += 1
      continue
    }

    let matched: MatchResult | null = null
    for (const matcher of matchers) {
      const result = matcher(lines, index, ctx, baseLine)
      // next が前進しない結果は非マッチ扱いにし、無限ループを防ぐ（不変条件は MatchResult 参照）
      if (result !== null && result.next > index) {
        matched = result
        break
      }
    }

    if (matched === null) {
      if (pending.length === 0) {
        pendingFrom = index
      }
      pending.push(line)
      index += 1
      continue
    }

    // 保留中のテキストを先に段落として確定し、ブロックとの前後関係を保つ
    flushPending()
    nodes.push(...matched.nodes)
    index = matched.next
  }

  flushPending()
  return nodes
}
