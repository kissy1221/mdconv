import type { ConvertResult, Format } from './types.js'

/**
 * Markdown / Backlog記法 を双方向に変換する。SPEC 2.4
 *
 * Phase 2（足場）時点のダミー実装。変換ロジックは未実装のため、
 * SPEC 2.4 の「警告付きパススルー」に従い原文をそのまま返し、未実装である旨を warnings に記録する。
 */
export function convert(source: string, from: Format, to: Format): ConvertResult {
  if (from === to) {
    return { output: source, warnings: [] }
  }

  if (source.length === 0) {
    return { output: '', warnings: [] }
  }

  return {
    output: source,
    warnings: [
      {
        line: 1,
        reason: `${from} → ${to} の変換は未実装のため、原文をそのまま出力しました`,
        source,
      },
    ],
  }
}
