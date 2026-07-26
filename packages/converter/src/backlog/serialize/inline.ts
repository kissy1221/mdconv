import type { PhrasingContent } from 'mdast'
import { type ConvertContext, warn } from '../../context.js'
import { INLINE_DELIMITERS } from '../../mapping.js'
import { stringifyMarkdown } from '../../markdown/stringify.js'
import { WARNING_REASONS } from '../../warnings.js'

const BY_TYPE = new Map<string, string>(
  INLINE_DELIMITERS.map((delimiter) => [delimiter.mdastType, delimiter.backlog]),
)

/** まだ Backlog 記法に写せないノードは Markdown のまま残す（第2段の残り） */
function asMarkdown(nodes: PhrasingContent[]): string {
  return stringifyMarkdown({
    type: 'root',
    children: [{ type: 'paragraph', children: nodes }],
  }).trimEnd()
}

/** 囲み記号の入れ子（太字の中の斜体など）があるか */
function hasNestedDelimiter(nodes: PhrasingContent[]): boolean {
  return nodes.some((node) => {
    if (BY_TYPE.has(node.type)) {
      return true
    }
    return 'children' in node && hasNestedDelimiter(node.children as PhrasingContent[])
  })
}

function serializeNode(node: PhrasingContent, ctx: ConvertContext): string {
  const delimiter = BY_TYPE.get(node.type)

  if (delimiter !== undefined && 'children' in node) {
    const children = node.children as PhrasingContent[]
    // 重ねた場合の Backlog 側の挙動が未検証のため、推測せず原文を残す（mapping の strong-emphasis）
    if (hasNestedDelimiter(children)) {
      const original = asMarkdown([node])
      warn(ctx, WARNING_REASONS.inlineDelimiterNest, original)
      return original
    }
    return `${delimiter}${serializeInline(children, ctx)}${delimiter}`
  }

  if (node.type === 'text') {
    return node.value
  }

  return asMarkdown([node])
}

/**
 * インライン要素を Backlog 記法に変換する。
 * 囲み記号だけで表せる記法は mapping データから引く（SPEC 2.1.1）。
 */
export function serializeInline(children: PhrasingContent[], ctx: ConvertContext): string {
  return children.map((node) => serializeNode(node, ctx)).join('')
}
