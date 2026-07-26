import type { BlockContent, Blockquote, Paragraph } from 'mdast'
import { warn } from '../../../context.js'
import { WARNING_REASONS } from '../../../warnings.js'
import type { BlockMatcher } from '../block.js'
import { opensBlock } from '../block-start.js'
import { parseInline } from '../inline.js'

const NESTED = /^>{2,}/
const QUOTE_LINE = /^>[ \t]?(.*)$/

export const matchQuoteLine: BlockMatcher = (lines, index, ctx, baseLine) => {
  const line = lines[index] ?? ''

  if (NESTED.test(line)) {
    warn(ctx, WARNING_REASONS.nestedBlockquote, line, baseLine + index)
    // text ノードだと mdast-util-to-markdown が行頭の '>' を無条件にエスケープし、
    // 原文を保てない（\>> nested になる）。html ノードは無加工で出力されるため、
    // 「原文のまま残す」という要件を満たすにはこちらを使う（matchContents と同じ対処）
    const paragraph: Paragraph = { type: 'paragraph', children: [{ type: 'html', value: line }] }
    return { nodes: [paragraph], next: index + 1 }
  }

  if (!QUOTE_LINE.test(line)) {
    return null
  }

  const body: string[] = []
  let cursor = index

  while (cursor < lines.length) {
    const current = lines[cursor] ?? ''
    if (NESTED.test(current)) {
      break
    }
    const matched = QUOTE_LINE.exec(current)
    if (matched === null) {
      break
    }
    body.push(matched[1] ?? '')
    cursor += 1
  }

  // 段落以外のブロックを含む引用行は Backlog 側の挙動が未検証（設計 5.1）。
  // 推測せず原文のまま残す（matchQuoteBlock と同じ規則）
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
