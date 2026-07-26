import type { List, ListItem } from 'mdast'
import { type ConvertContext, trackLine, warn } from '../../../context.js'
import { WARNING_REASONS } from '../../../warnings.js'
import { serializeNode } from '../index.js'
import { serializeInline } from '../inline.js'

export function serializeList(node: List, ctx: ConvertContext, depth: number): string {
  trackLine(ctx, node)
  const marker = node.ordered === true ? '+' : '-'
  if (node.ordered === true && typeof node.start === 'number' && node.start !== 1) {
    warn(ctx, WARNING_REASONS.orderedListStart, String(node.start))
  }
  return node.children.map((item) => serializeListItem(item, ctx, depth, marker)).join('\n')
}

function serializeListItem(
  item: ListItem,
  ctx: ConvertContext,
  depth: number,
  marker: string,
): string {
  const prefix = marker.repeat(depth)
  const checkbox = typeof item.checked === 'boolean' ? (item.checked ? ' [x]' : ' [ ]') : ''
  const lines: string[] = []

  const [first, ...rest] = item.children
  const head =
    first !== undefined && first.type === 'paragraph' ? serializeInline(first.children) : ''
  lines.push(`${prefix}${checkbox} ${head}`.trimEnd())

  const tail = first !== undefined && first.type === 'paragraph' ? rest : item.children
  for (const child of tail) {
    if (child.type === 'list') {
      lines.push(serializeList(child, ctx, depth + 1))
      continue
    }
    const serialized = serializeNode(child, ctx)
    trackLine(ctx, child)
    warn(ctx, WARNING_REASONS.listItemBlock, serialized)
    lines.push(serialized)
  }
  return lines.join('\n')
}
