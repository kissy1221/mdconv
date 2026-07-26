import type { Link, PhrasingContent } from 'mdast'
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

/**
 * 地の文が Backlog 側で記法として読み直されないように、記号を打ち消す。
 * エスケープは入力のバックスラッシュを維持するのではなく、出力側で必要なぶんを
 * 付け直す（mapping の escape）。
 */
function escapeBacklog(text: string): string {
  return text.replace(/'''|''|%%|\[\[|&br;/g, (matched) =>
    matched
      .split('')
      .map((character) => `\\${character}`)
      .join(''),
  )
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
    return escapeBacklog(node.value)
  }

  if (node.type === 'break') {
    return '&br;'
  }

  if (node.type === 'link') {
    return serializeLink(node, ctx)
  }

  // Backlog に対応記法がないものは原文を残して警告する（mapping の image-url / inline-html）
  if (node.type === 'image' || node.type === 'imageReference') {
    const original = asMarkdown([node])
    warn(ctx, WARNING_REASONS.imageUrl, original)
    return original
  }

  if (node.type === 'html') {
    warn(ctx, WARNING_REASONS.inlineHtml, node.value)
    return node.value
  }

  return asMarkdown([node])
}

/**
 * リンクは Markdown と Backlog で形が違う（[表示](URL) ⇔ [[表示>URL]]）ため、
 * 囲み記号のデータでは表せず個別に扱う。
 */
function serializeLink(node: Link, ctx: ConvertContext): string {
  if (node.title != null && node.title !== '') {
    warn(ctx, WARNING_REASONS.linkTitle, node.title)
  }

  const label = serializeInline(node.children, ctx)

  // 表示文字が URL と同じなら記号を付けない。どちらの記法でも裸の URL は
  // リンクとして扱われるため、そのまま出すのが読みやすい
  return label === node.url ? node.url : `[[${label}>${node.url}]]`
}

/**
 * インライン要素を Backlog 記法に変換する。
 * 囲み記号だけで表せる記法は mapping データから引く（SPEC 2.1.1）。
 */
export function serializeInline(children: PhrasingContent[], ctx: ConvertContext): string {
  return children.map((node) => serializeNode(node, ctx)).join('')
}
