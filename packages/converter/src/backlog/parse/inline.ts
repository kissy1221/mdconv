import type { PhrasingContent } from 'mdast'
import { parseMarkdown } from '../../markdown/parse.js'

/**
 * 第1段のインライン処理。Backlog のインライン記法は第2段で実装するため、
 * ここでは Markdown として再解析し、Markdown 記法の情報を保持する。
 *
 * 再解析が「ちょうど1つの段落」にならなかった場合は、内容を落とさないために
 * 原文そのままの text ノード1つへ倒す（SPEC 2.4「黙って落とさない」の砦）。
 * 先頭ブロックの children だけを返すと2つ目以降のブロックが消えるため、
 * children.length の判定は必須である。
 */
export function parseInline(text: string): PhrasingContent[] {
  const parsed = parseMarkdown(text)
  const first = parsed.children[0]
  if (parsed.children.length !== 1 || first === undefined || first.type !== 'paragraph') {
    return [{ type: 'text', value: text }]
  }
  return first.children
}
