import type { PhrasingContent } from 'mdast'
import { stringifyMarkdown } from '../../markdown/stringify.js'

/**
 * 第1段のインライン処理。Backlog のインライン記法は第2段で実装するため、
 * ここでは Markdown 記法のまま保持する（情報を落とさないことを優先する）。
 */
export function serializeInline(children: PhrasingContent[]): string {
  return stringifyMarkdown({
    type: 'root',
    children: [{ type: 'paragraph', children }],
  }).trimEnd()
}
