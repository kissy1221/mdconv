import type { Paragraph } from 'mdast'
import type { ConvertContext } from '../../../context.js'
import { serializeInline } from '../inline.js'

export function serializeParagraph(node: Paragraph, ctx: ConvertContext): string {
  return serializeInline(node.children, ctx)
}
