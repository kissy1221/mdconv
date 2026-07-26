import type { Heading } from 'mdast'
import { serializeInline } from '../inline.js'

export function serializeHeading(node: Heading): string {
  return `${'*'.repeat(node.depth)} ${serializeInline(node.children)}`
}
