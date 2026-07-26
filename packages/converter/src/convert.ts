import { fromBacklog } from './backlog/parse/index.js'
import { toBacklog } from './backlog/serialize/index.js'
import { createContext } from './context.js'
import { parseMarkdown } from './markdown/parse.js'
import { stringifyMarkdown } from './markdown/stringify.js'
import type { ConvertResult, Format } from './types.js'

/**
 * Markdown / Backlog記法 を双方向に変換する。SPEC 2.4
 *
 * 変換不能な要素は黙って落とさず、原文を output に残して warnings に記録する。
 * 例外は投げない。
 */
export function convert(source: string, from: Format, to: Format): ConvertResult {
  if (from === to) {
    return { output: source, warnings: [] }
  }

  const ctx = createContext(source)

  if (from === 'markdown') {
    return { output: toBacklog(parseMarkdown(source), ctx), warnings: ctx.warnings }
  }

  const root = fromBacklog(source, ctx)
  const output = root.children.length === 0 ? '' : stringifyMarkdown(root)
  return { output, warnings: ctx.warnings }
}
