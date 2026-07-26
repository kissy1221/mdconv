import type { Paragraph } from 'mdast'
import { warn } from '../../../context.js'
import { WARNING_REASONS } from '../../../warnings.js'
import type { BlockMatcher } from '../block.js'

const CONTENTS = /^#contents[ \t]*$/

export const matchContents: BlockMatcher = (lines, index, ctx, baseLine) => {
  const line = lines[index] ?? ''
  if (!CONTENTS.test(line)) {
    return null
  }
  warn(ctx, WARNING_REASONS.contents, line, baseLine + index)
  // text ノードだと mdast-util-to-markdown が行頭の '#' を無条件にエスケープし、
  // 原文を保てない（\#contents になる）。html ノードは無加工で出力されるため、
  // 「原文のまま残す」という要件を満たすにはこちらを使う
  const paragraph: Paragraph = { type: 'paragraph', children: [{ type: 'html', value: line }] }
  return { nodes: [paragraph], next: index + 1 }
}
