import type { Paragraph } from 'mdast'
import { serializeInline } from '../inline.js'

export function serializeParagraph(node: Paragraph): string {
  return serializeInline(node.children)
}
