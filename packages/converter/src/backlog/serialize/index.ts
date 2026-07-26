import type { Root, RootContent } from 'mdast'
import { type ConvertContext, trackLine, warn } from '../../context.js'
import { WARNING_REASONS } from '../../warnings.js'
import { serializeBlockquote } from './handlers/blockquote.js'
import { serializeCode } from './handlers/code.js'
import { serializeHeading } from './handlers/heading.js'
import { serializeList } from './handlers/list.js'
import { serializeParagraph } from './handlers/paragraph.js'
import { serializeTable } from './handlers/table.js'
import { serializeThematicBreak } from './handlers/thematic-break.js'
import { originalText } from './original.js'

/** mdast を Backlog 記法に変換する */
export function toBacklog(root: Root, ctx: ConvertContext): string {
  const blocks = root.children
    .map((node) => serializeNode(node, ctx))
    .filter((block) => block !== '')
  return blocks.length === 0 ? '' : `${blocks.join('\n\n')}\n`
}

export function serializeNode(node: RootContent, ctx: ConvertContext): string {
  trackLine(ctx, node)
  switch (node.type) {
    case 'heading':
      return serializeHeading(node, ctx)
    case 'paragraph':
      return serializeParagraph(node, ctx)
    case 'code':
      return serializeCode(node, ctx)
    case 'list':
      return serializeList(node, ctx, 1)
    case 'blockquote':
      return serializeBlockquote(node, ctx)
    case 'table':
      return serializeTable(node, ctx)
    case 'thematicBreak':
      return serializeThematicBreak(node, ctx)
    default:
      return passthrough(node, ctx)
  }
}

/** 変換対象外のノードを原文のまま残す（SPEC 2.4 警告付きパススルー） */
export function passthrough(node: RootContent, ctx: ConvertContext): string {
  const original = originalText(node, ctx)
  warn(ctx, WARNING_REASONS.unsupportedNode, original)
  return original
}
