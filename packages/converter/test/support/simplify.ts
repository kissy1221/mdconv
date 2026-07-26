import type { PhrasingContent, Root, RootContent } from 'mdast'

/**
 * position や spread など、変換で保存する必要のない情報を落として比較可能にする。
 * ラウンドトリップはテキストではなく mdast 構造の一致で判定する（SPEC 5章1）。
 */
export function simplify(root: Root): unknown {
  return root.children.map(simplifyNode)
}

function simplifyNode(node: RootContent): unknown {
  switch (node.type) {
    case 'heading':
      return { type: 'heading', depth: node.depth, children: simplifyPhrasing(node.children) }
    case 'paragraph':
      return { type: 'paragraph', children: simplifyPhrasing(node.children) }
    case 'code':
      return { type: 'code', lang: node.lang ?? null, value: node.value }
    case 'list':
      return {
        type: 'list',
        ordered: node.ordered === true,
        children: node.children.map((item) => ({
          checked: item.checked ?? null,
          children: item.children.map(simplifyNode),
        })),
      }
    case 'blockquote':
      return { type: 'blockquote', children: node.children.map(simplifyNode) }
    default:
      return { type: node.type }
  }
}

interface SimpleText {
  type: 'text'
  value: string
}

/**
 * インライン要素の構造を保ったまま比較可能にする。
 * 隣り合う text は連結する。記法の境界で分かれていた text が往復後に1つへ
 * まとまるのは表現差であって構造の違いではないため。
 */
function simplifyPhrasing(children: PhrasingContent[]): unknown[] {
  const simplified: unknown[] = []

  for (const child of children) {
    if (child.type === 'text') {
      const last = simplified[simplified.length - 1] as SimpleText | undefined
      if (last?.type === 'text') {
        last.value += child.value
      } else {
        simplified.push({ type: 'text', value: child.value } satisfies SimpleText)
      }
      continue
    }

    if (child.type === 'strong' || child.type === 'emphasis' || child.type === 'delete') {
      simplified.push({ type: child.type, children: simplifyPhrasing(child.children) })
      continue
    }

    simplified.push({ type: child.type })
  }

  return simplified
}
