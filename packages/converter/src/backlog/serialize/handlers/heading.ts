import type { Heading } from 'mdast'
import type { ConvertContext } from '../../../context.js'
import { serializeInline } from '../inline.js'

export function serializeHeading(node: Heading, ctx: ConvertContext): string {
  return `${'*'.repeat(node.depth)} ${serializeInline(node.children, ctx)}`
}
