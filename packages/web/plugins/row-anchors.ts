import type { Element, ElementContent, Root } from 'hast'
import { visit } from 'unist-util-visit'

/** 要素配下のテキストを連結する */
function textOf(node: ElementContent): string {
  if (node.type === 'text') {
    return node.value
  }
  if ('children' in node) {
    return node.children.map(textOf).join('')
  }
  return ''
}

/** 見出しアンカーと同じ体裁の断片識別子にする */
export function slugify(text: string): string {
  return text
    .trim()
    .toLowerCase()
    .replace(/[\s/]+/g, '-')
    .replace(/[^\p{L}\p{N}〜_-]/gu, '')
}

/**
 * 対応表の各行にアンカーを振る（SPEC 8章）。
 * 「backlog記法 コードブロック」のような記法別のロングテール検索の着地点にするため、
 * セクション見出しだけでなく行そのものを指せるようにする。
 * sanitize より後に置くこと。前に置くと id が書き換えられる。
 */
export function rehypeRowAnchors() {
  return (tree: Root): void => {
    const used = new Set<string>()

    visit(tree, 'element', (node: Element) => {
      if (node.tagName !== 'tr') {
        return
      }
      const firstCell = node.children.find(
        (child): child is Element => child.type === 'element' && child.tagName === 'td',
      )
      if (!firstCell) {
        return
      }

      const base = slugify(textOf(firstCell))
      if (base === '') {
        return
      }

      let id = base
      for (let n = 2; used.has(id); n += 1) {
        id = `${base}-${n}`
      }
      used.add(id)

      node.properties = { ...node.properties, id }
    })
  }
}
