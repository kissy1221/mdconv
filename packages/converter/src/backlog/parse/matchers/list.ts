import type { List, ListItem } from 'mdast'
import { type ConvertContext, warn } from '../../../context.js'
import { WARNING_REASONS } from '../../../warnings.js'
import type { BlockMatcher } from '../block.js'
import { parseInline } from '../inline.js'

const BULLET = /^(-+)[ \t]*(\[[ xX]\])?[ \t]+(.*)$/
const ORDERED = /^(\++)[ \t]*(\[[ xX]\])?[ \t]+(.*)$/

interface FlatItem {
  depth: number
  ordered: boolean
  checked: boolean | null
  text: string
  /** 元の行テキスト。警告の source に使う */
  raw: string
  /** 元の行番号 (1-origin)。警告の line に使う */
  line: number
}

function readMarker(
  line: string,
): { depth: number; ordered: boolean; checked: boolean | null; text: string } | null {
  for (const [pattern, ordered] of [
    [BULLET, false],
    [ORDERED, true],
  ] as const) {
    const matched = pattern.exec(line)
    if (matched === null) {
      continue
    }
    const marker = matched[1] ?? ''
    const box = matched[2]
    const checked = box === undefined ? null : box.toLowerCase() === '[x]'
    return { depth: marker.length, ordered, checked, text: matched[3] ?? '' }
  }
  return null
}

function readItem(raw: string, line: number): FlatItem | null {
  const marker = readMarker(raw)
  if (marker === null) {
    return null
  }
  return { ...marker, raw, line }
}

function createItem(item: FlatItem, ctx: ConvertContext): ListItem {
  return {
    type: 'listItem',
    checked: item.checked,
    spread: false,
    children: [{ type: 'paragraph', children: parseInline(item.text, ctx, item.line) }],
  }
}

function createList(item: FlatItem): List {
  return {
    type: 'list',
    ordered: item.ordered,
    start: item.ordered ? 1 : null,
    spread: false,
    children: [],
  }
}

/** 深さ付きのフラットな項目列を入れ子の mdast list に組み上げる */
function buildList(items: readonly FlatItem[], ctx: ConvertContext): List {
  const root = createList(items[0] as FlatItem)
  const stack: List[] = [root]

  for (const item of items) {
    while (stack.length > item.depth) {
      stack.pop()
    }

    while (stack.length < item.depth) {
      const parent = stack[stack.length - 1] as List
      const lastItem = parent.children[parent.children.length - 1]
      const nested = createList(item)
      if (lastItem === undefined) {
        // 深さが飛んでいる場合は空の親項目を補って構造を保つ（警告なし。5.4 参照）
        parent.children.push({ type: 'listItem', checked: null, spread: false, children: [nested] })
      } else {
        lastItem.children.push(nested)
      }
      stack.push(nested)
    }

    const current = stack[stack.length - 1] as List
    // 既存項目のあるリストにマーカー種別（箇条書き/番号付き）が異なる項目を足す場合、
    // 先頭項目の種別に統一する。区別が失われるため警告する（5.4）
    if (current.children.length > 0 && current.ordered !== item.ordered) {
      warn(ctx, WARNING_REASONS.listMarkerMixed, item.raw, item.line)
    }
    current.children.push(createItem(item, ctx))
  }

  return root
}

export const matchList: BlockMatcher = (lines, index, ctx, baseLine) => {
  if (readItem(lines[index] ?? '', baseLine + index) === null) {
    return null
  }

  const items: FlatItem[] = []
  let cursor = index

  while (cursor < lines.length) {
    const item = readItem(lines[cursor] ?? '', baseLine + cursor)
    if (item === null) {
      break
    }
    items.push(item)
    cursor += 1
  }

  return { nodes: [buildList(items, ctx)], next: cursor }
}
