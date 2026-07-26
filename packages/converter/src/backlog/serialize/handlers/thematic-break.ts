import type { ThematicBreak } from 'mdast'
import { type ConvertContext, warn } from '../../../context.js'
import { WARNING_REASONS } from '../../../warnings.js'
import { originalText } from '../original.js'

export function serializeThematicBreak(node: ThematicBreak, ctx: ConvertContext): string {
  const original = originalText(node, ctx)
  warn(ctx, WARNING_REASONS.thematicBreak, original)
  return original
}
