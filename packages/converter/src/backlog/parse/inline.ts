import type { PhrasingContent } from 'mdast'
import { INLINE_DELIMITERS } from '../../mapping.js'

/**
 * Backlog 記法のインライン要素を mdast に変換する。
 *
 * 囲み記号は mapping データから引く（SPEC 2.1.1）。INLINE_DELIMITERS は記号の長い順に
 * 並んでいるため、'''斜体''' を ''太字'' 2つとして誤読しない。
 * 閉じ記号のない記号はただの文字として扱う（解釈不能な入力を通す。SPEC 2.3）。
 */
export function parseInline(text: string): PhrasingContent[] {
  const nodes: PhrasingContent[] = []
  let buffer = ''
  let index = 0

  const flush = (): void => {
    if (buffer !== '') {
      nodes.push({ type: 'text', value: buffer })
      buffer = ''
    }
  }

  while (index < text.length) {
    const matched = INLINE_DELIMITERS.find((delimiter) => {
      if (!text.startsWith(delimiter.backlog, index)) {
        return false
      }
      const from = index + delimiter.backlog.length
      return text.indexOf(delimiter.backlog, from) > from
    })

    if (matched === undefined) {
      buffer += text[index]
      index += 1
      continue
    }

    const from = index + matched.backlog.length
    const close = text.indexOf(matched.backlog, from)

    flush()
    nodes.push({ type: matched.mdastType, children: parseInline(text.slice(from, close)) })
    index = close + matched.backlog.length
  }

  flush()
  return nodes
}
