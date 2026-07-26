import type { Link, PhrasingContent } from 'mdast'
import { type ConvertContext, warn } from '../../context.js'
import { INLINE_DELIMITERS, MAPPINGS } from '../../mapping.js'
import { WARNING_REASONS } from '../../warnings.js'

/** 二重かっこの中身。中身の解釈は readLink が決める。行内記法なので改行はまたがない */
const BRACKETED = /^\[\[([^\]\n]+)\]\]/
/** 裸の URL。どちらの記法でもリンクとして扱われる */
const BARE_URL = /^https?:\/\/[^\s<>[\]|]+/
const URL_LIKE = /^https?:\/\//

/** Backlog にしかない記法。見つけたら変換せず原文を残して警告する */
const BACKLOG_ONLY = MAPPINGS.flatMap((mapping) =>
  mapping.backlogPattern !== undefined && mapping.warning !== undefined
    ? [{ pattern: mapping.backlogPattern, reason: WARNING_REASONS[mapping.warning] }]
    : [],
)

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
 * 囲み記号と「Backlog にしかない記法」は mapping データから引く（SPEC 2.1.1）。
 * INLINE_DELIMITERS は記号の長い順に並んでいるため、'''斜体''' を ''太字'' 2つとして
 * 誤読しない。閉じ記号のない記号はただの文字として扱う（SPEC 2.3）。
 *
 * @param startLine この文字列が元テキストの何行目から始まるか（警告の行番号に使う）
 */
export function parseInline(
  text: string,
  ctx?: ConvertContext,
  startLine?: number,
): PhrasingContent[] {
  const nodes: PhrasingContent[] = []
  let buffer = ''
  let index = 0

  const flush = (): void => {
    if (buffer !== '') {
      nodes.push({ type: 'text', value: buffer })
      buffer = ''
    }
  }

  const lineAt = (offset: number): number =>
    (startLine ?? 1) + (text.slice(0, offset).match(/\n/g)?.length ?? 0)

  while (index < text.length) {
    const rest = text.slice(index)

    // バックスラッシュは次の1文字を記法から外す
    if (text[index] === '\\' && index + 1 < text.length) {
      buffer += text[index + 1]
      index += 2
      continue
    }

    if (rest.startsWith('&br;')) {
      flush()
      nodes.push({ type: 'break' })
      index += 4
      continue
    }

    const backlogOnly = BACKLOG_ONLY.find(({ pattern }) => pattern.test(rest))
    if (backlogOnly !== undefined) {
      const matched = backlogOnly.pattern.exec(rest)?.[0] as string
      flush()
      nodes.push({ type: 'text', value: matched })
      if (ctx !== undefined) {
        warn(ctx, backlogOnly.reason, matched, lineAt(index))
      }
      index += matched.length
      continue
    }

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
    nodes.push({
      type: delimiter.mdastType,
      children: parseInline(text.slice(from, close), ctx, lineAt(from)),
    })
    index = close + delimiter.backlog.length
  }

  flush()
  return nodes
}
