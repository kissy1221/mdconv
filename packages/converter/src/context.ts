import type { ConvertWarning } from './types.js'

export interface ConvertContext {
  /** 元テキストの行配列（読み取り専用）。警告パススルー時の原文取得に使う */
  readonly lines: readonly string[]
  /** 蓄積した警告。ConvertResult.warnings にそのまま渡す */
  readonly warnings: ConvertWarning[]
  /** 現在処理中の行番号 (1-origin) */
  line: number
}

export function createContext(source: string): ConvertContext {
  return { lines: source.split('\n'), warnings: [], line: 1 }
}

export function warn(ctx: ConvertContext, reason: string, source: string, line?: number): void {
  ctx.warnings.push({ line: line ?? ctx.line, reason, source })
}

/** 1-origin・両端を含む行範囲で原文を切り出す */
export function sliceLines(ctx: ConvertContext, startLine: number, endLine: number): string {
  return ctx.lines.slice(startLine - 1, endLine).join('\n')
}

/**
 * ノードの position から行カーソルを更新する。
 * position が欠落しているノード（合成 mdast など）では直近の行番号を引き継ぐ。
 */
export function trackLine(
  ctx: ConvertContext,
  node: { position?: { start: { line: number } } | undefined },
): number {
  const line = node.position?.start.line
  if (typeof line === 'number') {
    ctx.line = line
  }
  return ctx.line
}
