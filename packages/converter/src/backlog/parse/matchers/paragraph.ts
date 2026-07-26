import type { Paragraph } from 'mdast'
import type { BlockMatcher } from '../block.js'
import { parseInline } from '../inline.js'

/** 他のどのマッチャにも該当しない連続行を1つの段落にまとめる。必ず最後に登録する */
export const matchParagraph: BlockMatcher = (lines, index) => {
  const collected: string[] = []
  let cursor = index

  while (cursor < lines.length && (lines[cursor] ?? '').trim() !== '') {
    collected.push(lines[cursor] ?? '')
    cursor += 1
  }

  if (collected.length === 0) {
    return null
  }

  const paragraph: Paragraph = { type: 'paragraph', children: parseInline(collected.join('\n')) }
  return { nodes: [paragraph], next: cursor }
}
