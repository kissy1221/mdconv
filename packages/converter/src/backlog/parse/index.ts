import type { Root } from 'mdast'
import type { ConvertContext } from '../../context.js'
import { type BlockMatcher, parseBlocks } from './block.js'
import { matchHeading } from './matchers/heading.js'
import { matchParagraph } from './matchers/paragraph.js'

/** 判定順。段落は必ず最後に置く */
const MATCHERS: readonly BlockMatcher[] = [matchHeading, matchParagraph]

/** Backlog 記法を mdast に解析する */
export function fromBacklog(source: string, ctx: ConvertContext): Root {
  const lines = source === '' ? [] : source.split('\n')
  // 末尾の改行は行の終端であって空行ではない。空要素として拾わないよう落とす
  if (lines.length > 0 && lines[lines.length - 1] === '') {
    lines.pop()
  }
  return { type: 'root', children: parseBlocks(lines, ctx, 1, MATCHERS) }
}
