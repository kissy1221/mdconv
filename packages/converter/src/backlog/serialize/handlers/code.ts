import type { Code } from 'mdast'
import { type ConvertContext, warn } from '../../../context.js'
import { WARNING_REASONS } from '../../../warnings.js'
import { originalText } from '../original.js'

/** Backlog ヘルプが明記する言語。これ以外は言語情報を保持できない */
const SUPPORTED_LANGUAGES = new Set(['java', 'cs'])

export function serializeCode(node: Code, ctx: ConvertContext): string {
  const lang = node.lang ?? ''
  if (lang !== '' && !SUPPORTED_LANGUAGES.has(lang)) {
    // source は「該当元テキスト」（SPEC 2.4）。UI が元テキスト上の該当箇所へ
    // ジャンプできるよう、言語名ではなくノードの原文を渡す（失われた言語名は原文に含まれる）
    warn(ctx, WARNING_REASONS.codeLanguage, originalText(node, ctx))
    return `{code}\n${node.value}\n{/code}`
  }
  const open = lang === '' ? '{code}' : `{code:${lang}}`
  return `${open}\n${node.value}\n{/code}`
}
