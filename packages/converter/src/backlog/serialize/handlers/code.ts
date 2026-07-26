import type { Code } from 'mdast'
import { type ConvertContext, warn } from '../../../context.js'
import { WARNING_REASONS } from '../../../warnings.js'

/** Backlog ヘルプが明記する言語。これ以外は言語情報を保持できない */
const SUPPORTED_LANGUAGES = new Set(['java', 'cs'])

export function serializeCode(node: Code, ctx: ConvertContext): string {
  const lang = node.lang ?? ''
  if (lang !== '' && !SUPPORTED_LANGUAGES.has(lang)) {
    warn(ctx, WARNING_REASONS.codeLanguage, lang)
    return `{code}\n${node.value}\n{/code}`
  }
  const open = lang === '' ? '{code}' : `{code:${lang}}`
  return `${open}\n${node.value}\n{/code}`
}
