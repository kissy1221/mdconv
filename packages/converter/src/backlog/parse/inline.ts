import type { Paragraph, PhrasingContent } from 'mdast'
import { parseMarkdown } from '../../markdown/parse.js'

/**
 * 第1段のインライン処理。Backlog のインライン記法は第2段で実装するため、
 * ここでは Markdown として再解析し、Markdown 記法の情報を保持する。
 */
export function parseInline(text: string): PhrasingContent[] {
  const root = parseMarkdown(text)
  const first = root.children[0]
  if (first === undefined || first.type !== 'paragraph') {
    return [{ type: 'text', value: text }]
  }
  return (first as Paragraph).children
}
