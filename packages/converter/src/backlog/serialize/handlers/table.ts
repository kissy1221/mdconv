import type { Table } from 'mdast'
import { type ConvertContext, warn } from '../../../context.js'
import { WARNING_REASONS } from '../../../warnings.js'
import { serializeInline } from '../inline.js'

/**
 * 表を Backlog 記法にする。
 * Backlog はヘッダー行を行末の `h` で示す。列そろえに相当する記法はない。
 */
export function serializeTable(node: Table, ctx: ConvertContext): string {
  if (node.align?.some((align) => align != null)) {
    warn(ctx, WARNING_REASONS.tableAlignment, '')
  }

  return node.children
    .map((row, index) => {
      const cells = row.children.map((cell) => serializeInline(cell.children, ctx))
      const line = `|${cells.join('|')}|`
      // GFM の表は先頭行が必ずヘッダー
      return index === 0 ? `${line}h` : line
    })
    .join('\n')
}
