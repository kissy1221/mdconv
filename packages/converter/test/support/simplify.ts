import type { Root, RootContent } from 'mdast'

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
      return { type: 'heading', depth: node.depth, text: textOf(node.children) }
    case 'paragraph':
      return { type: 'paragraph', text: textOf(node.children) }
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

function textOf(children: { type: string; value?: string }[]): string {
  return children.map((child) => child.value ?? '').join('')
}
