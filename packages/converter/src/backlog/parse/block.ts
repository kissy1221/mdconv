import type { RootContent } from 'mdast'
import type { ConvertContext } from '../../context.js'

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
 * どのマッチャも成立しない行は呼び出し側の最終マッチャ（段落）が引き取る。
 */
export function parseBlocks(
  lines: readonly string[],
  ctx: ConvertContext,
  baseLine: number,
  matchers: readonly BlockMatcher[],
): RootContent[] {
  const nodes: RootContent[] = []
  let index = 0

  while (index < lines.length) {
    ctx.line = baseLine + index
    if ((lines[index] ?? '').trim() === '') {
      index += 1
      continue
    }

    let matched = false
    for (const matcher of matchers) {
      const result = matcher(lines, index, ctx, baseLine)
      // next が前進しない結果は非マッチ扱いにし、無限ループを防ぐ（不変条件は MatchResult 参照）
      if (result !== null && result.next > index) {
        nodes.push(...result.nodes)
        index = result.next
        matched = true
        break
      }
    }

    if (!matched) {
      index += 1
    }
  }

  return nodes
}
