import type { BlockContent, Blockquote, Paragraph } from 'mdast'
import { warn } from '../../../context.js'
import { WARNING_REASONS } from '../../../warnings.js'
import type { BlockMatcher } from '../block.js'
import { opensBlock } from '../block-start.js'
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

  // 段落以外のブロックを含む引用は Backlog 側の挙動が未検証。
  // 推測せず原文のまま残す（設計 5.1、シリアライザ側の blockquote ハンドラと同じ規則）
  if (body.some(opensBlock)) {
    const original = lines.slice(index, cursor).join('\n')
    warn(ctx, WARNING_REASONS.blockquoteBlockContent, original, baseLine + index)
    // text ノードだと行頭記号がエスケープされ原文を保てない。html ノードは無加工で
    // 出力されるため、原文をそのまま残す用途にはこちらを使う（設計 5.3）
    const paragraph: Paragraph = {
      type: 'paragraph',
      children: [{ type: 'html', value: original }],
    }
    return { nodes: [paragraph], next: cursor }
  }

  const children: BlockContent[] = body
    .join('\n')
    .split(/\n{2,}/)
    .filter((chunk) => chunk.trim() !== '')
    .map((chunk) => ({ type: 'paragraph', children: parseInline(chunk, ctx, baseLine + index) }))

  const blockquote: Blockquote = { type: 'blockquote', children }
  return { nodes: [blockquote], next: cursor }
}
