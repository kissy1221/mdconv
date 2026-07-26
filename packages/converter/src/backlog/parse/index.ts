import type { Root } from 'mdast'
import type { ConvertContext } from '../../context.js'
import { type BlockMatcher, parseBlocks } from './block.js'
import { matchCodeBlock } from './matchers/code.js'
import { matchContents } from './matchers/contents.js'
import { matchHeading } from './matchers/heading.js'
import { matchList } from './matchers/list.js'
import { matchQuoteBlock } from './matchers/quote-block.js'
import { matchQuoteLine } from './matchers/quote-line.js'
import { matchTable } from './matchers/table.js'

/**
 * 判定順。囲みブロックを先に置く。
 * 段落マッチャは存在しない。どのマッチャも成立しない行は parseBlocks が
 * 保留バッファに溜めて段落に確定する（block.ts 参照）。
 */
const MATCHERS: readonly BlockMatcher[] = [
  matchCodeBlock,
  matchQuoteBlock,
  matchContents,
  matchQuoteLine,
  matchHeading,
  matchList,
  matchTable,
]

/** Backlog 記法を mdast に解析する */
export function fromBacklog(source: string, ctx: ConvertContext): Root {
  const lines = source === '' ? [] : source.split('\n')
  // 末尾の改行は行の終端であって空行ではない。空要素として拾わないよう落とす
  if (lines.length > 0 && lines[lines.length - 1] === '') {
    lines.pop()
  }
  return { type: 'root', children: parseBlocks(lines, ctx, 1, MATCHERS) }
}
