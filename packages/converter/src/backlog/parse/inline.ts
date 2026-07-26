import type { Link, PhrasingContent } from 'mdast'
import { INLINE_DELIMITERS } from '../../mapping.js'

/** 二重かっこの中身。中身の解釈は readLink が決める。行内記法なので改行はまたがない */
const BRACKETED = /^\[\[([^\]\n]+)\]\]/
/** 裸の URL。どちらの記法でもリンクとして扱われる */
const BARE_URL = /^https?:\/\/[^\s<>[\]|]+/
const URL_LIKE = /^https?:\/\//

function link(url: string, label: string): Link {
  return { type: 'link', url, title: null, children: [{ type: 'text', value: label }] }
}

/**
 * 二重かっこをリンクとして読む。リンクでなければ null を返す。
 *
 * [[URL]] の URL には `:` が含まれるため、区切り記号の探索より先に
 * 中身が URL そのものかを判定する。課題キー（[[BLG-87]]）のように
 * URL でも区切りもない中身はリンクではない。
 */
function readLink(inner: string): Link | null {
  if (URL_LIKE.test(inner)) {
    return link(inner, inner)
  }

  for (const separator of ['>', ':']) {
    const at = inner.indexOf(separator)
    if (at > 0 && at < inner.length - 1) {
      return link(inner.slice(at + 1), inner.slice(0, at))
    }
  }

  return null
}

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
    const rest = text.slice(index)

    const bracketed = BRACKETED.exec(rest)
    if (bracketed !== null) {
      const parsed = readLink(bracketed[1] as string)
      if (parsed !== null) {
        flush()
        nodes.push(parsed)
        index += bracketed[0].length
        continue
      }
    }

    const urlMatch = BARE_URL.exec(rest)
    if (urlMatch !== null) {
      flush()
      nodes.push(link(urlMatch[0], urlMatch[0]))
      index += urlMatch[0].length
      continue
    }

    const delimiter = INLINE_DELIMITERS.find((candidate) => {
      if (!text.startsWith(candidate.backlog, index)) {
        return false
      }
      const from = index + candidate.backlog.length
      return text.indexOf(candidate.backlog, from) > from
    })

    if (delimiter === undefined) {
      buffer += text[index]
      index += 1
      continue
    }

    const from = index + delimiter.backlog.length
    const close = text.indexOf(delimiter.backlog, from)

    flush()
    nodes.push({ type: delimiter.mdastType, children: parseInline(text.slice(from, close)) })
    index = close + delimiter.backlog.length
  }

  flush()
  return nodes
}
