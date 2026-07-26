import type { Blockquote } from 'mdast'
import { type ConvertContext, warn } from '../../../context.js'
import { WARNING_REASONS } from '../../../warnings.js'
import { serializeNode } from '../index.js'
import { originalText } from '../original.js'

export function serializeBlockquote(node: Blockquote, ctx: ConvertContext): string {
  if (node.children.some((child) => child.type === 'blockquote')) {
    const original = originalText(node, ctx)
    warn(ctx, WARNING_REASONS.nestedBlockquote, original)
    return original
  }

  if (node.children.some((child) => child.type !== 'paragraph')) {
    const original = originalText(node, ctx)
    warn(ctx, WARNING_REASONS.blockquoteBlockContent, original)
    return original
  }

  const body = node.children.map((child) => serializeNode(child, ctx)).join('\n\n')
  return body
    .split('\n')
    .map((line) => (line === '' ? '>' : `> ${line}`))
    .join('\n')
}
