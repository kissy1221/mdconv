import type { RootContent } from 'mdast'
import { type ConvertContext, sliceLines } from '../../context.js'
import { stringifyMarkdown } from '../../markdown/stringify.js'

/**
 * 警告パススルー（SPEC 2.4）で output と ConvertWarning.source に載せる原文を取り出す。
 * position があれば元テキストを切り出し、無ければ Markdown として復元する。
 */
export function originalText(node: RootContent, ctx: ConvertContext): string {
  return node.position
    ? sliceLines(ctx, node.position.start.line, node.position.end.line)
    : stringifyMarkdown({ type: 'root', children: [node] }).trimEnd()
}
