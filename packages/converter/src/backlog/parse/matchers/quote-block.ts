import type { BlockContent, Blockquote } from 'mdast'
import { warn } from '../../../context.js'
import { WARNING_REASONS } from '../../../warnings.js'
import type { BlockMatcher } from '../block.js'
import { parseInline } from '../inline.js'

const QUOTE_OPEN = /^\{quote\}[ \t]*$/
const QUOTE_CLOSE = /^\{\/quote\}[ \t]*$/

export const matchQuoteBlock: BlockMatcher = (lines, index, ctx, baseLine) => {
  if (!QUOTE_OPEN.test(lines[index] ?? '')) {
    return null
  }

  const body: string[] = []
  let cursor = index + 1
  let closed = false

  while (cursor < lines.length) {
    if (QUOTE_CLOSE.test(lines[cursor] ?? '')) {
      closed = true
      cursor += 1
      break
    }
    body.push(lines[cursor] ?? '')
    cursor += 1
  }

  if (!closed) {
    warn(ctx, WARNING_REASONS.unclosedBlock, lines[index] ?? '', baseLine + index)
  }

  const children: BlockContent[] = body
    .join('\n')
    .split(/\n{2,}/)
    .filter((chunk) => chunk.trim() !== '')
    .map((chunk) => ({ type: 'paragraph', children: parseInline(chunk) }))

  const blockquote: Blockquote = { type: 'blockquote', children }
  return { nodes: [blockquote], next: cursor }
}
